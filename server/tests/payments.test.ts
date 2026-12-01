/**
 * Razorpay payment flow test. No MongoDB or network needed: the Enrollment model
 * and Razorpay's HTTP API are stubbed.  Run: npm run test:payments
 */
import assert from "node:assert/strict";
import crypto from "node:crypto";

process.env.RAZORPAY_KEY_ID = "rzp_test_key";
process.env.RAZORPAY_KEY_SECRET = "test_secret";
process.env.RAZORPAY_WEBHOOK_SECRET = "hook_secret";

import Enrollment from "../src/modules/enrollments/enrollment.model";
import {
  createPaymentOrder,
  verifyPayment,
  razorpayWebhook,
} from "../src/modules/payments/payment.controller";

const COURSE = "64b7f0f2a1b2c3d4e5f60718";
const STUDENT = "64b7f0f2a1b2c3d4e5f60719";

const hmac = (secret: string, data: string | Buffer) =>
  crypto.createHmac("sha256", secret).update(data).digest("hex");

const mockRes = () => {
  const r: any = { statusCode: 200, body: undefined };
  r.status = (c: number) => ((r.statusCode = c), r);
  r.json = (b: unknown) => ((r.body = b), r);
  return r;
};

const makeEnrollment = (over: Record<string, unknown> = {}) => {
  const e: any = {
    _id: { toString: () => "enr_1" },
    student: STUDENT,
    course: COURSE,
    status: "pending",
    paymentStatus: "pending",
    amount: 49,
    saved: false,
    async save() { this.saved = true; },
    ...over,
  };
  return e;
};

const next = (err?: unknown) => { if (err) throw err; };
let passed = 0;
const test = async (name: string, fn: () => Promise<void>) => {
  await fn();
  passed++;
  console.log(`  ok  ${name}`);
};

(async () => {
  // ---- create order ----
  await test("creates a Razorpay order for a pending enrollment (amount in paise)", async () => {
    const enr = makeEnrollment();
    (Enrollment as any).findOne = async () => enr;
    let sent: any;
    globalThis.fetch = (async (url: string, init: any) => {
      sent = { url, init, body: JSON.parse(init.body) };
      return { ok: true, json: async () => ({ id: "order_abc", amount: 4900, currency: "INR" }) };
    }) as any;

    const res = mockRes();
    await createPaymentOrder({ userId: STUDENT, params: { courseId: COURSE } } as any, res, next);

    assert.equal(res.statusCode, 200);
    assert.equal(sent.url, "https://api.razorpay.com/v1/orders");
    assert.equal(sent.body.amount, 4900);
    assert.equal(sent.body.currency, "INR");
    assert.equal(sent.init.headers.Authorization, "Basic " + Buffer.from("rzp_test_key:test_secret").toString("base64"));
    assert.equal(enr.razorpayOrderId, "order_abc");
    assert.ok(enr.saved);
    assert.deepEqual(res.body.data, { orderId: "order_abc", amount: 4900, currency: "INR", keyId: "rzp_test_key" });
    // the secret must never be sent to the browser
    assert.ok(!JSON.stringify(res.body).includes("test_secret"));
  });

  await test("refuses to create an order when there is no enrollment or it is already paid", async () => {
    (Enrollment as any).findOne = async () => null;
    let res = mockRes();
    await createPaymentOrder({ userId: STUDENT, params: { courseId: COURSE } } as any, res, next);
    assert.equal(res.statusCode, 404);

    (Enrollment as any).findOne = async () => makeEnrollment({ paymentStatus: "paid", status: "active" });
    res = mockRes();
    await createPaymentOrder({ userId: STUDENT, params: { courseId: COURSE } } as any, res, next);
    assert.equal(res.statusCode, 409);
  });

  // ---- verify ----
  await test("verify: valid signature activates the enrollment", async () => {
    const enr = makeEnrollment({ razorpayOrderId: "order_abc" });
    (Enrollment as any).findOne = async () => enr;
    let update: any;
    (Enrollment as any).findOneAndUpdate = async (filter: any, upd: any) => {
      update = { filter, upd };
      return { ...enr, ...upd.$set };
    };
    const sig = hmac("test_secret", "order_abc|pay_123");
    const res = mockRes();
    await verifyPayment(
      { userId: STUDENT, params: { courseId: COURSE }, body: { razorpay_order_id: "order_abc", razorpay_payment_id: "pay_123", razorpay_signature: sig } } as any,
      res, next,
    );
    assert.equal(res.statusCode, 200);
    assert.equal(update.filter.razorpayOrderId, "order_abc");
    assert.equal(update.upd.$set.status, "active");
    assert.equal(update.upd.$set.paymentStatus, "paid");
    assert.equal(update.upd.$set.paymentId, "pay_123");
  });

  await test("verify: forged signature is rejected and nothing is unlocked", async () => {
    (Enrollment as any).findOne = async () => makeEnrollment({ razorpayOrderId: "order_abc" });
    let activated = false;
    (Enrollment as any).findOneAndUpdate = async () => { activated = true; return null; };
    const res = mockRes();
    await verifyPayment(
      { userId: STUDENT, params: { courseId: COURSE }, body: { razorpay_order_id: "order_abc", razorpay_payment_id: "pay_123", razorpay_signature: hmac("wrong", "order_abc|pay_123") } } as any,
      res, next,
    );
    assert.equal(res.statusCode, 400);
    assert.equal(activated, false);
  });

  await test("verify: an order id that belongs to a different enrollment is rejected", async () => {
    (Enrollment as any).findOne = async () => makeEnrollment({ razorpayOrderId: "order_abc" });
    const res = mockRes();
    await verifyPayment(
      { userId: STUDENT, params: { courseId: COURSE }, body: { razorpay_order_id: "order_OTHER", razorpay_payment_id: "pay_1", razorpay_signature: hmac("test_secret", "order_OTHER|pay_1") } } as any,
      res, next,
    );
    assert.equal(res.statusCode, 404);
  });

  // ---- webhook ----
  const payload = {
    event: "payment.captured",
    payload: { payment: { entity: { id: "pay_999", order_id: "order_xyz" } } },
  };
  const raw = Buffer.from(JSON.stringify(payload));

  await test("webhook: valid signature activates the enrollment", async () => {
    let upd: any;
    (Enrollment as any).findOneAndUpdate = async (f: any, u: any) => { upd = { f, u }; return {}; };
    const res = mockRes();
    await razorpayWebhook(
      { headers: { "x-razorpay-signature": hmac("hook_secret", raw) }, rawBody: raw, body: payload } as any,
      res, next,
    );
    assert.equal(res.statusCode, 200);
    assert.equal(upd.f.razorpayOrderId, "order_xyz");
    assert.equal(upd.u.$set.paymentId, "pay_999");
  });

  await test("webhook: bad or missing signature is rejected", async () => {
    let activated = false;
    (Enrollment as any).findOneAndUpdate = async () => { activated = true; return {}; };
    let res = mockRes();
    await razorpayWebhook({ headers: { "x-razorpay-signature": hmac("nope", raw) }, rawBody: raw, body: payload } as any, res, next);
    assert.equal(res.statusCode, 400);
    res = mockRes();
    await razorpayWebhook({ headers: {}, rawBody: raw, body: payload } as any, res, next);
    assert.equal(res.statusCode, 400);
    assert.equal(activated, false);
  });

  console.log(`\n${passed} payment tests passed`);
})().catch((e) => { console.error(e); process.exit(1); });
