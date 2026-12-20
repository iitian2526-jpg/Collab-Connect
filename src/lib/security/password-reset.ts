import { z } from "zod";
import {
  deliverEmailPasswordReset,
  deliverSmsOtp,
} from "@/lib/auth/messaging-provider";
import { getStore, nextId } from "@/lib/data/store";
import {
  generateNumericOtp,
  hashIdentifier,
  hashOtp,
  hashPassword,
  signSessionValue,
  timingSafeEqualHex,
  verifySignedSessionValue,
} from "@/lib/security/crypto";
import { checkApiRateLimit } from "@/lib/security/rate-limit";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export const OTP_TTL_MS = 10 * 60 * 1000; // 10 minutes
export const RESEND_COOLDOWN_MS = 60 * 1000; // 60 seconds
export const MAX_OTP_ATTEMPTS = 5;

export const StrongPasswordSchema = z
  .string()
  .min(10, "Password must be at least 10 characters.")
  .max(128, "Password cannot exceed 128 characters.")
  .regex(/[A-Z]/, "Password must include at least one uppercase letter.")
  .regex(/[a-z]/, "Password must include at least one lowercase letter.")
  .regex(/[0-9]/, "Password must include at least one number.")
  .regex(/[^A-Za-z0-9]/, "Password must include at least one special character.");

/**
 * Normalizes country code + local phone number into strict E.164 format (+[1-9][0-9]{6,14}).
 */
export function normalizeE164Phone(
  countryCode: string,
  localNumber: string
): string | null {
  const ccDigits = countryCode.replace(/[^\d]/g, "");
  const numDigits = localNumber.replace(/[^\d]/g, "").replace(/^0+/, "");
  if (!ccDigits || !numDigits) return null;
  const candidate = `+${ccDigits}${numDigits}`;
  return /^\+[1-9]\d{6,14}$/.test(candidate) ? candidate : null;
}

export async function requestPasswordReset(params: {
  channel: "email" | "sms";
  identifier: string;
  ip: string;
  redirectBaseUrl: string;
}): Promise<{
  ok: boolean;
  statusCode: number;
  message: string;
  cooldownRemainingSec?: number;
  providerConfigured?: boolean;
}> {
  const normalized =
    params.channel === "email"
      ? params.identifier.trim().toLowerCase()
      : params.identifier.trim();

  // 1. Per-IP rate limit (10 requests / 15 min)
  const ipRate = await checkApiRateLimit(`rl:reset:ip:${params.ip}`, 10, 900);
  if (!ipRate.allowed) {
    return {
      ok: false,
      statusCode: 429,
      message: "Too many reset requests from your network. Please try again later.",
    };
  }

  const idHash = hashIdentifier(`${params.channel}:${normalized}`);
  const store = getStore();
  const now = Date.now();

  // 2. Resend cooldown (60 seconds per identifier)
  const cooldownUntil = store.resetCooldowns.get(idHash) ?? 0;
  if (cooldownUntil > now) {
    return {
      ok: false,
      statusCode: 429,
      cooldownRemainingSec: Math.ceil((cooldownUntil - now) / 1000),
      message: "Please wait before requesting another verification code.",
    };
  }

  // 3. Per-identifier rate limit (3 requests / 15 min)
  const idRate = await checkApiRateLimit(`rl:reset:id:${idHash}`, 3, 900);
  if (!idRate.allowed) {
    return {
      ok: false,
      statusCode: 429,
      message: "Verification code limit reached for this account. Try again in 15 minutes.",
    };
  }

  store.resetCooldowns.set(idHash, now + RESEND_COOLDOWN_MS);

  // Invalidate any previous unused tokens for this identifier
  for (const tok of store.passwordResetTokens) {
    if (tok.identifierHash === idHash && !tok.usedAt) {
      tok.usedAt = now;
    }
  }

  let matchedUserId: string | null = null;
  let matchedEmail: string | null = null;

  const admin = createSupabaseAdminClient();
  if (admin) {
    const col = params.channel === "email" ? "email" : "phone_e164";
    const { data: prof } = await admin
      .from("profiles")
      .select("id, email")
      .eq(col, normalized)
      .maybeSingle();
    if (prof) {
      matchedUserId = prof.id;
      matchedEmail = prof.email;
    }
    await admin
      .from("password_reset_tokens")
      .update({ used_at: new Date(now).toISOString() })
      .eq("identifier_hash", idHash)
      .is("used_at", null);
  } else {
    const matchedUser =
      params.channel === "email"
        ? store.users.find((u) => u.email.toLowerCase() === normalized)
        : store.users.find((u) => u.phoneE164 === normalized);
    matchedUserId = matchedUser?.id ?? null;
    matchedEmail = matchedUser?.email ?? null;
  }

  const otp = generateNumericOtp(6);
  const otpHash = hashOtp(`${params.channel}:${normalized}`, otp);
  const expiresAtIso = new Date(now + OTP_TTL_MS).toISOString();

  if (admin) {
    await admin.from("password_reset_tokens").insert({
      user_id: matchedUserId,
      channel: params.channel,
      identifier_hash: idHash,
      otp_hash: otpHash,
      attempts: 0,
      max_attempts: MAX_OTP_ATTEMPTS,
      expires_at: expiresAtIso,
    });
  }

  store.passwordResetTokens.unshift({
    id: nextId("prt"),
    userId: matchedUserId,
    channel: params.channel,
    identifierHash: idHash,
    otpHash,
    attempts: 0,
    maxAttempts: MAX_OTP_ATTEMPTS,
    lockedUntil: null,
    expiresAt: now + OTP_TTL_MS,
    usedAt: null,
    createdAt: now,
  });

  // Deliver only if a matching account exists (always return generic message)
  let providerConfigured = true;
  if (matchedUserId) {
    const delivery =
      params.channel === "email"
        ? await deliverEmailPasswordReset({
            toEmail: matchedEmail ?? normalized,
            otp,
            redirectUrl: `${params.redirectBaseUrl}/auth/callback?next=/reset-password`,
          })
        : await deliverSmsOtp({
            toPhoneE164: normalized,
            otp,
          });
    providerConfigured = delivery.provider !== "unconfigured";
  }

  return {
    ok: true,
    statusCode: 200,
    providerConfigured,
    message:
      "If an account matches those details, a verification code has been sent (valid for 10 minutes).",
  };
}

export async function verifyPasswordResetOtp(params: {
  channel: "email" | "sms";
  identifier: string;
  otp: string;
}): Promise<
  | { ok: true; resetTicket: string }
  | { ok: false; statusCode: number; error: string }
> {
  const normalized =
    params.channel === "email"
      ? params.identifier.trim().toLowerCase()
      : params.identifier.trim();
  const idHash = hashIdentifier(`${params.channel}:${normalized}`);
  const store = getStore();
  const now = Date.now();
  const admin = createSupabaseAdminClient();

  if (admin) {
    const { data: row } = await admin
      .from("password_reset_tokens")
      .select("*")
      .eq("identifier_hash", idHash)
      .is("used_at", null)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (!row || new Date(row.expires_at).getTime() < now) {
      return {
        ok: false,
        statusCode: 400,
        error: "Invalid or expired verification code.",
      };
    }

    if (row.locked_until && new Date(row.locked_until).getTime() > now) {
      return {
        ok: false,
        statusCode: 429,
        error: "Too many incorrect attempts. Please request a new verification code.",
      };
    }

    const candidateHash = hashOtp(`${params.channel}:${normalized}`, params.otp.trim());
    if (!timingSafeEqualHex(candidateHash, row.otp_hash)) {
      const nextAttempts = Number(row.attempts ?? 0) + 1;
      const locked = nextAttempts >= Number(row.max_attempts ?? MAX_OTP_ATTEMPTS);
      await admin
        .from("password_reset_tokens")
        .update({
          attempts: nextAttempts,
          locked_until: locked ? new Date(now + OTP_TTL_MS).toISOString() : null,
          used_at: locked ? new Date(now).toISOString() : null,
        })
        .eq("id", row.id);

      return locked
        ? {
            ok: false,
            statusCode: 429,
            error: "Maximum verification attempts exceeded. Request a new code.",
          }
        : {
            ok: false,
            statusCode: 400,
            error: "Invalid or expired verification code.",
          };
    }

    await admin
      .from("password_reset_tokens")
      .update({ used_at: new Date(now).toISOString() })
      .eq("id", row.id);

    const ticketExpiry = now + 5 * 60 * 1000;
    const resetTicket = signSessionValue(
      `${row.id}:${row.user_id ?? "none"}:${ticketExpiry}`
    );
    return { ok: true, resetTicket };
  }

  const record = store.passwordResetTokens.find(
    (t) => t.identifierHash === idHash && t.usedAt === null
  );

  if (!record || record.expiresAt < now) {
    return {
      ok: false,
      statusCode: 400,
      error: "Invalid or expired verification code.",
    };
  }

  if (record.lockedUntil && record.lockedUntil > now) {
    return {
      ok: false,
      statusCode: 429,
      error: "Too many incorrect attempts. Please request a new verification code.",
    };
  }

  const candidateHash = hashOtp(`${params.channel}:${normalized}`, params.otp.trim());
  if (!timingSafeEqualHex(candidateHash, record.otpHash)) {
    record.attempts += 1;
    if (record.attempts >= record.maxAttempts) {
      record.lockedUntil = now + OTP_TTL_MS;
      record.usedAt = now;
      return {
        ok: false,
        statusCode: 429,
        error: "Maximum verification attempts exceeded. Request a new code.",
      };
    }
    return {
      ok: false,
      statusCode: 400,
      error: "Invalid or expired verification code.",
    };
  }

  record.usedAt = now;
  const ticketExpiry = now + 5 * 60 * 1000;
  const resetTicket = signSessionValue(
    `${record.id}:${record.userId ?? "none"}:${ticketExpiry}`
  );
  return { ok: true, resetTicket };
}

export async function completePasswordResetWithTicket(params: {
  ticket: string;
  newPassword: string;
}): Promise<
  | { ok: true; userId: string | null }
  | { ok: false; statusCode: number; error: string }
> {
  const verified = verifySignedSessionValue(params.ticket);
  if (!verified) {
    return { ok: false, statusCode: 401, error: "Invalid or expired reset session." };
  }

  const [tokenId, userId, expiryStr] = verified.split(":");
  const expiry = Number(expiryStr);
  if (!tokenId || !Number.isFinite(expiry) || expiry < Date.now()) {
    return { ok: false, statusCode: 401, error: "Reset session has expired." };
  }

  const parsedPw = StrongPasswordSchema.safeParse(params.newPassword);
  if (!parsedPw.success) {
    return {
      ok: false,
      statusCode: 400,
      error: parsedPw.error.issues[0]?.message ?? "Password does not meet security policy.",
    };
  }

  const admin = createSupabaseAdminClient();
  if (admin) {
    if (userId && userId !== "none") {
      const { error } = await admin.auth.admin.updateUserById(userId, {
        password: parsedPw.data,
      });
      if (error) {
        return {
          ok: false,
          statusCode: 400,
          error: "Unable to update password. Request a new reset code.",
        };
      }
      await admin.auth.admin.signOut(userId, "global").catch(() => undefined);
      await admin
        .from("profiles")
        .update({ session_version: Date.now() % 1000000 })
        .eq("id", userId);
      await admin
        .from("password_reset_tokens")
        .update({ used_at: new Date().toISOString() })
        .eq("user_id", userId)
        .is("used_at", null);
      return { ok: true, userId };
    }
    return { ok: true, userId: null };
  }

  const store = getStore();
  const tokenRecord = store.passwordResetTokens.find((t) => t.id === tokenId);
  if (!tokenRecord) {
    return { ok: false, statusCode: 401, error: "Invalid reset ticket." };
  }

  if (userId && userId !== "none") {
    const user = store.users.find((u) => u.id === userId);
    if (user) {
      user.passwordHash = hashPassword(parsedPw.data);
      user.sessionVersion = (user.sessionVersion ?? 1) + 1;

      const now = Date.now();
      for (const t of store.passwordResetTokens) {
        if (t.userId === user.id && !t.usedAt) {
          t.usedAt = now;
        }
      }
      return { ok: true, userId: user.id };
    }
  }

  return { ok: true, userId: null };
}
