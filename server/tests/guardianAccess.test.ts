/**
 * Guardian "email + invite code" access test. No MongoDB needed: models are stubbed.
 * Run: npm run test:guardian
 */
import assert from "node:assert/strict";

process.env.JWT_SECRET = "test-secret";

import { GuardianAccess } from "../src/modules/guardians/guardianAccess.model";
import { User } from "../src/modules/auth/auth.model";
import { accessWithInviteCode } from "../src/modules/guardians/guardianAccess.controller";

const mockRes = () => {
  const r: any = { statusCode: 200, body: undefined, cookies: [] as string[] };
  r.status = (c: number) => ((r.statusCode = c), r);
  r.json = (b: unknown) => ((r.body = b), r);
  r.cookie = (name: string) => r.cookies.push(name);
  return r;
};

const makeLink = (over: Record<string, unknown> = {}) => {
  const l: any = {
    student: "student1",
    guardianEmail: "parent@gmail.com",
    inviteToken: "a".repeat(48),
    status: "pending",
    guardianUser: undefined,
    saved: false,
    async save() { this.saved = true; },
    ...over,
  };
  return l;
};

// asyncHandler does not return its promise, so wait until the handler answers or errors.
const run = (body: Record<string, unknown>) =>
  new Promise<{ res: any; error: any }>((resolve) => {
    const res = mockRes();
    const json = res.json;
    res.json = (b: unknown) => {
      json(b);
      resolve({ res, error: undefined });
      return res;
    };
    (accessWithInviteCode as any)({ body } as any, res, (error: unknown) => resolve({ res, error }));
  });

let passed = 0;
const test = async (name: string, fn: () => Promise<void>) => {
  await fn();
  passed++;
  console.log(`  ok  ${name}`);
};

const body = { email: "parent@gmail.com", code: "a".repeat(48) };

(async () => {
  await test("new parent: creates a password-less guardian account, accepts the link, signs in", async () => {
    const link = makeLink();
    (GuardianAccess as any).findOne = async (q: any) => {
      assert.equal(q.inviteToken, body.code);
      assert.equal(q.guardianEmail, "parent@gmail.com");
      return link;
    };
    (User as any).findOne = async () => null;
    let created: any;
    (User as any).create = async (doc: any) => { created = doc; return { ...doc, id: "64b7f0f2a1b2c3d4e5f60001", _id: "64b7f0f2a1b2c3d4e5f60001" }; };

    const { res, error } = await run(body);
    assert.equal(error, undefined);
    assert.equal(res.statusCode, 200);
    assert.equal(created.role, "guardian");
    assert.equal(created.email, "parent@gmail.com");
    assert.ok(created.password && created.password !== body.code, "password is a random hash");
    assert.equal(link.status, "accepted");
    assert.ok(link.saved);
    assert.deepEqual(res.cookies, ["sf_token"]);
    assert.equal(res.body.data.user.role, "guardian");
    assert.ok(!JSON.stringify(res.body).includes("password"));
  });

  await test("returning parent can sign in again with the same code", async () => {
    const guardian = { id: "u_g", _id: "u_g", name: "Parent", email: "parent@gmail.com", role: "guardian", isActive: true };
    const link = makeLink({ status: "accepted", guardianUser: { toString: () => "u_g" } });
    (GuardianAccess as any).findOne = async () => link;
    (User as any).findOne = async () => guardian;
    let createdCalled = false;
    (User as any).create = async () => { createdCalled = true; return {}; };

    const { res, error } = await run(body);
    assert.equal(error, undefined);
    assert.equal(res.statusCode, 200);
    assert.equal(createdCalled, false);
  });

  await test("wrong email or wrong code gives the same 401 (nothing to guess)", async () => {
    (GuardianAccess as any).findOne = async () => null;
    const { error } = await run({ email: "x@y.com", code: "b".repeat(48) });
    assert.equal(error.statusCode, 401);
    assert.equal(error.message, "Invalid email or invite code");
  });

  await test("revoked invite is refused", async () => {
    (GuardianAccess as any).findOne = async () => makeLink({ status: "revoked" });
    const { error } = await run(body);
    assert.equal(error.statusCode, 403);
  });

  await test("an email that already has a real account (student/instructor) is NOT signed in by code", async () => {
    (GuardianAccess as any).findOne = async () => makeLink();
    (User as any).findOne = async () => ({ id: "u_s", role: "student", isActive: true });
    const { res, error } = await run(body);
    assert.equal(error.statusCode, 409);
    assert.deepEqual(res.cookies, []);
  });

  await test("an invite already used by a different account is refused", async () => {
    (GuardianAccess as any).findOne = async () =>
      makeLink({ status: "accepted", guardianUser: { toString: () => "someone_else" } });
    (User as any).findOne = async () => ({ id: "u_g", role: "guardian", isActive: true });
    const { res, error } = await run(body);
    assert.equal(error.statusCode, 409);
    assert.deepEqual(res.cookies, []);
  });

  console.log(`\n${passed} guardian access tests passed`);
})().catch((e) => { console.error(e); process.exit(1); });
