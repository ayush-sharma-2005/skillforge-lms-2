import crypto from "crypto";

import { ApiError } from "../../utils/ApiError";

const RAZORPAY_API = "https://api.razorpay.com/v1";

// Demo mode lets you test the whole enroll -> pay -> unlock flow without Razorpay keys.
// It is opt-in (PAYMENT_MODE=demo) and is always disabled when NODE_ENV=production.
export const isDemoPaymentMode = (): boolean =>
  process.env.PAYMENT_MODE === "demo" &&
  process.env.NODE_ENV !== "production";

export const getRazorpayKeys = (): { keyId: string; keySecret: string } => {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;

  if (!keyId || !keySecret) {
    throw new ApiError(
      503,
      "Online payment is not configured on the server yet"
    );
  }

  return { keyId, keySecret };
};

export interface RazorpayOrder {
  id: string;
  amount: number;
  currency: string;
  receipt: string;
  status: string;
}

// Razorpay works in the smallest currency unit (paise for INR).
export const toSubunits = (amount: number): number =>
  Math.round(amount * 100);

export const createRazorpayOrder = async (input: {
  amount: number;
  receipt: string;
  notes?: Record<string, string>;
}): Promise<RazorpayOrder> => {
  const { keyId, keySecret } = getRazorpayKeys();

  const response = await fetch(`${RAZORPAY_API}/orders`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization:
        "Basic " + Buffer.from(`${keyId}:${keySecret}`).toString("base64"),
    },
    body: JSON.stringify({
      amount: toSubunits(input.amount),
      currency: process.env.RAZORPAY_CURRENCY || "INR",
      receipt: input.receipt,
      notes: input.notes,
    }),
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    console.error("Razorpay order creation failed:", response.status, detail);
    throw new ApiError(502, "Could not start the payment. Please try again.");
  }

  return (await response.json()) as RazorpayOrder;
};

const safeEqualHex = (expected: string, received: string): boolean => {
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(received, "utf8");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
};

// Checkout success callback: signature = HMAC_SHA256(order_id|payment_id, key_secret)
export const verifyCheckoutSignature = (
  orderId: string,
  paymentId: string,
  signature: string
): boolean => {
  const { keySecret } = getRazorpayKeys();
  const expected = crypto
    .createHmac("sha256", keySecret)
    .update(`${orderId}|${paymentId}`)
    .digest("hex");

  return safeEqualHex(expected, signature);
};

// Webhook: signature = HMAC_SHA256(raw request body, webhook_secret)
export const verifyWebhookSignature = (
  rawBody: Buffer,
  signature: string
): boolean => {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret) return false;

  const expected = crypto
    .createHmac("sha256", secret)
    .update(rawBody)
    .digest("hex");

  return safeEqualHex(expected, signature);
};