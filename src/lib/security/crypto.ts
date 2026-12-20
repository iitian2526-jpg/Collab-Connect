import crypto from "node:crypto";

const globalForSecret = globalThis as unknown as {
  __ccSessionSecret?: string;
  __ccOtpPepper?: string;
};

function getSessionSecret(): string {
  if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16) {
    return process.env.SESSION_SECRET;
  }
  if (!globalForSecret.__ccSessionSecret) {
    globalForSecret.__ccSessionSecret = crypto.randomBytes(32).toString("hex");
  }
  return globalForSecret.__ccSessionSecret;
}

function getOtpPepper(): string {
  if (process.env.OTP_HASH_PEPPER && process.env.OTP_HASH_PEPPER.length >= 16) {
    return process.env.OTP_HASH_PEPPER;
  }
  if (!globalForSecret.__ccOtpPepper) {
    globalForSecret.__ccOtpPepper = crypto.randomBytes(32).toString("hex");
  }
  return globalForSecret.__ccOtpPepper;
}

export function signSessionValue(value: string): string {
  const sig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(value)
    .digest("hex");
  return `${value}.${sig}`;
}

export function verifySignedSessionValue(token: string): string | null {
  const dotIndex = token.lastIndexOf(".");
  if (dotIndex <= 0) return null;
  const value = token.slice(0, dotIndex);
  const providedSig = token.slice(dotIndex + 1);
  const expectedSig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(value)
    .digest("hex");

  const a = Buffer.from(providedSig, "utf8");
  const b = Buffer.from(expectedSig, "utf8");
  if (a.length !== b.length) return null;
  return crypto.timingSafeEqual(a, b) ? value : null;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(":");
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(keyHex, "hex");
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

export function hashIdentifier(normalizedIdentifier: string): string {
  return crypto
    .createHmac("sha256", getOtpPepper())
    .update(normalizedIdentifier)
    .digest("hex");
}

export function hashOtp(normalizedIdentifier: string, otp: string): string {
  return crypto
    .createHmac("sha256", getOtpPepper())
    .update(`${normalizedIdentifier}:${otp}`)
    .digest("hex");
}

export function timingSafeEqualHex(aHex: string, bHex: string): boolean {
  const a = Buffer.from(aHex, "utf8");
  const b = Buffer.from(bHex, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function generateNumericOtp(digits = 6): string {
  const min = 10 ** (digits - 1);
  const max = 10 ** digits;
  return String(crypto.randomInt(min, max));
}
