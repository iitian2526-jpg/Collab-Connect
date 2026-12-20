import { createSupabaseServerClient, isSupabaseServerConfigured } from "@/lib/supabase/server";

export interface DeliveryResult {
  delivered: boolean;
  provider:
    | "resend"
    | "supabase-email"
    | "twilio-sms"
    | "dev-memory-only"
    | "unconfigured";
}

export function isEmailProviderConfigured(): boolean {
  const resendKey = process.env.RESEND_API_KEY?.trim();
  const resendFrom = process.env.RESEND_FROM_EMAIL?.trim();
  return Boolean((resendKey && resendFrom) || isSupabaseServerConfigured());
}

export function isSmsProviderConfigured(): boolean {
  const sid = process.env.TWILIO_ACCOUNT_SID?.trim();
  const token = process.env.TWILIO_AUTH_TOKEN?.trim();
  const from = process.env.TWILIO_FROM_NUMBER?.trim();
  return Boolean(sid && token && from);
}

/**
 * Sends a time-limited Email password-reset OTP / link strictly from server-side.
 * Never logs raw emails, tokens, or OTPs.
 */
export async function deliverEmailPasswordReset(params: {
  toEmail: string;
  otp: string;
  redirectUrl: string;
}): Promise<DeliveryResult> {
  const resendKey = process.env.RESEND_API_KEY?.trim();
  const resendFrom = process.env.RESEND_FROM_EMAIL?.trim();

  if (resendKey && resendFrom) {
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendKey}`,
          "Content-Type": "application/json",
        },
        signal: AbortSignal.timeout(7000),
        body: JSON.stringify({
          from: resendFrom,
          to: [params.toEmail],
          subject: "CollabConnect Password Reset Verification Code",
          text: `Your single-use CollabConnect verification code is ${params.otp}. It expires in 10 minutes. If you did not request this, ignore this email.`,
        }),
      });
      if (res.ok) {
        return { delivered: true, provider: "resend" };
      }
    } catch {
      // Fall through cleanly
    }
  }

  if (isSupabaseServerConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      try {
        const { error } = await supabase.auth.resetPasswordForEmail(
          params.toEmail,
          { redirectTo: params.redirectUrl }
        );
        if (!error) {
          return { delivered: true, provider: "supabase-email" };
        }
      } catch {
        // Fall through
      }
    }
  }

  if (process.env.NODE_ENV !== "production") {
    return { delivered: true, provider: "dev-memory-only" };
  }

  return { delivered: false, provider: "unconfigured" };
}

/**
 * Sends a time-limited Mobile E.164 SMS/WhatsApp OTP strictly from server-side.
 * Fail-closed in production when Twilio credentials are missing.
 */
export async function deliverSmsOtp(params: {
  toPhoneE164: string;
  otp: string;
}): Promise<DeliveryResult> {
  const sid = process.env.TWILIO_ACCOUNT_SID?.trim();
  const token = process.env.TWILIO_AUTH_TOKEN?.trim();
  const from = process.env.TWILIO_FROM_NUMBER?.trim();

  if (sid && token && from) {
    try {
      const authHeader = Buffer.from(`${sid}:${token}`).toString("base64");
      const formBody = new URLSearchParams({
        To: params.toPhoneE164,
        From: from,
        Body: `CollabConnect verification code: ${params.otp}. Valid for 10 minutes. Do not share this code.`,
      });

      const res = await fetch(
        `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(
          sid
        )}/Messages.json`,
        {
          method: "POST",
          headers: {
            Authorization: `Basic ${authHeader}`,
            "Content-Type": "application/x-www-form-urlencoded",
          },
          signal: AbortSignal.timeout(7000),
          body: formBody.toString(),
        }
      );
      if (res.ok) {
        return { delivered: true, provider: "twilio-sms" };
      }
    } catch {
      // Fail closed below in production
    }
  }

  if (process.env.NODE_ENV !== "production") {
    return { delivered: true, provider: "dev-memory-only" };
  }

  return { delivered: false, provider: "unconfigured" };
}
