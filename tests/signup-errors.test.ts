import test from "node:test";
import assert from "node:assert/strict";
import { mapSupabaseSignupError } from "../src/lib/auth/signup-errors";

test("mapSupabaseSignupError distinguishes existing account errors", () => {
  const res = mapSupabaseSignupError({
    code: "user_already_exists",
    message: "User already registered",
    status: 422,
  });
  assert.equal(res.errorCode, "ALREADY_REGISTERED");
  assert.equal(res.status, 409);
  assert.match(res.error, /already exists/i);
});

test("mapSupabaseSignupError identifies email rate limits instead of masking as invalid details", () => {
  const res = mapSupabaseSignupError({
    code: "over_email_send_rate_limit",
    message: "Email rate limit exceeded",
    status: 429,
  });
  assert.equal(res.errorCode, "RATE_LIMITED");
  assert.equal(res.status, 429);
  assert.match(res.error, /Too many verification emails/i);
});

test("mapSupabaseSignupError identifies weak password, invalid email, config mismatch, and DB trigger errors", () => {
  assert.equal(
    mapSupabaseSignupError({ code: "weak_password", status: 422 }).errorCode,
    "WEAK_PASSWORD"
  );
  assert.equal(
    mapSupabaseSignupError({ code: "email_address_invalid", status: 400 }).errorCode,
    "INVALID_EMAIL"
  );
  assert.equal(
    mapSupabaseSignupError({ message: "fetch failed", status: 0 }).errorCode,
    "AUTH_CONFIG_ERROR"
  );
  assert.equal(
    mapSupabaseSignupError({ message: "Invalid API key", status: 401 }).errorCode,
    "AUTH_CONFIG_ERROR"
  );
  assert.equal(
    mapSupabaseSignupError({
      message: "Database error saving new user",
      status: 500,
    }).errorCode,
    "DB_TRIGGER_ERROR"
  );
});
