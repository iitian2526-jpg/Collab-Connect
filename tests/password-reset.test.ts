import test, { beforeEach } from "node:test";
import assert from "node:assert/strict";
import { getStore, resetStore } from "../src/lib/data/store";
import {
  hashOtp,
  hashPassword,
  verifyPassword,
} from "../src/lib/security/crypto";
import {
  completePasswordResetWithTicket,
  normalizeE164Phone,
  requestPasswordReset,
  StrongPasswordSchema,
  verifyPasswordResetOtp,
} from "../src/lib/security/password-reset";
import {
  decodeSessionPayload,
  encodeSessionPayload,
} from "../src/lib/auth/session";

beforeEach(() => {
  resetStore();
});

test("E.164 mobile normalization validates country codes and strips leading zeros", () => {
  assert.equal(normalizeE164Phone("+91", "09800000001"), "+919800000001");
  assert.equal(normalizeE164Phone("1", "(415) 555-2671"), "+14155552671");
  assert.equal(normalizeE164Phone("+91", "123"), null);
  assert.equal(normalizeE164Phone("0", "9800000001"), null);
});

test("Strong password policy rejects weak passwords and scrypt verifies strong ones", () => {
  assert.equal(StrongPasswordSchema.safeParse("weak123").success, false);
  assert.equal(StrongPasswordSchema.safeParse("NoSpecialChar1").success, false);
  assert.equal(StrongPasswordSchema.safeParse("Str0ng!Pass#26").success, true);

  const hash = hashPassword("Str0ng!Pass#26");
  assert.equal(verifyPassword("Str0ng!Pass#26", hash), true);
  assert.equal(verifyPassword("WrongPass!26", hash), false);
});

test("Forgot password returns generic message for unknown accounts and enforces 60s resend cooldown", async () => {
  const unknownRes = await requestPasswordReset({
    channel: "email",
    identifier: "nobody@example.com",
    ip: "127.0.0.10",
    redirectBaseUrl: "http://localhost:3000",
  });
  assert.equal(unknownRes.ok, true);
  assert.match(unknownRes.message, /If an account matches/i);

  const secondImmediate = await requestPasswordReset({
    channel: "email",
    identifier: "nobody@example.com",
    ip: "127.0.0.10",
    redirectBaseUrl: "http://localhost:3000",
  });
  assert.equal(secondImmediate.ok, false);
  assert.equal(secondImmediate.statusCode, 429);
});

test("OTP verification locks out after 5 wrong attempts", async () => {
  const res = await requestPasswordReset({
    channel: "sms",
    identifier: "+919800000001",
    ip: "127.0.0.20",
    redirectBaseUrl: "http://localhost:3000",
  });
  assert.equal(res.ok, true);

  for (let i = 0; i < 4; i++) {
    const attempt = await verifyPasswordResetOtp({
      channel: "sms",
      identifier: "+919800000001",
      otp: "000000",
    });
    assert.equal(attempt.ok, false);
    if (!attempt.ok) assert.equal(attempt.statusCode, 400);
  }

  const fifth = await verifyPasswordResetOtp({
    channel: "sms",
    identifier: "+919800000001",
    otp: "000000",
  });
  assert.equal(fifth.ok, false);
  if (!fifth.ok) assert.equal(fifth.statusCode, 429);
});

test("Valid OTP reset updates password hash and revokes older sessionVersion cookies", async () => {
  const store = getStore();
  const user = store.users.find((u) => u.id === "brand-1")!;
  const oldCookie = encodeSessionPayload(user.id, user.sessionVersion ?? 1);

  await requestPasswordReset({
    channel: "sms",
    identifier: "+919800000001",
    ip: "127.0.0.30",
    redirectBaseUrl: "http://localhost:3000",
  });

  // Replace stored OTP hash with known test OTP hash to verify exact OTP flow
  store.passwordResetTokens[0].otpHash = hashOtp("sms:+919800000001", "654321");

  const verified = await verifyPasswordResetOtp({
    channel: "sms",
    identifier: "+919800000001",
    otp: "654321",
  });
  assert.equal(verified.ok, true);
  if (!verified.ok) return;

  const done = await completePasswordResetWithTicket({
    ticket: verified.resetTicket,
    newPassword: "NewStrong!Password99",
  });
  assert.equal(done.ok, true);
  assert.equal(user.sessionVersion, 2);
  assert.equal(verifyPassword("NewStrong!Password99", user.passwordHash!), true);

  const decodedOld = decodeSessionPayload(oldCookie);
  assert.ok(decodedOld && decodedOld.sessionVersion < user.sessionVersion!);
});
