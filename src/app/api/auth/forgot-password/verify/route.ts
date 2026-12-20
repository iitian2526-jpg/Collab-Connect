import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { RESET_TICKET_COOKIE } from "@/lib/auth/session";
import { withApiErrorBoundary } from "@/lib/security/api-guard";
import {
  normalizeE164Phone,
  verifyPasswordResetOtp,
} from "@/lib/security/password-reset";

const VerifyOtpSchema = z.object({
  channel: z.enum(["email", "sms"]),
  email: z.string().email().max(160).optional(),
  countryCode: z.string().max(6).optional(),
  phoneNumber: z.string().max(20).optional(),
  otp: z.string().regex(/^\d{6}$/, "Enter the 6-digit verification code."),
});

export async function POST(req: NextRequest) {
  return withApiErrorBoundary(async () => {
    const raw = await req.json().catch(() => null);
    const parsed = VerifyOtpSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid verification input." },
        { status: 400 }
      );
    }

    let identifier = "";
    if (parsed.data.channel === "email") {
      identifier = parsed.data.email?.trim().toLowerCase() ?? "";
      if (!identifier) {
        return NextResponse.json({ error: "Email is required." }, { status: 400 });
      }
    } else {
      const normalized = normalizeE164Phone(
        parsed.data.countryCode ?? "+91",
        parsed.data.phoneNumber ?? ""
      );
      if (!normalized) {
        return NextResponse.json(
          { error: "Valid mobile number is required." },
          { status: 400 }
        );
      }
      identifier = normalized;
    }

    const result = await verifyPasswordResetOtp({
      channel: parsed.data.channel,
      identifier,
      otp: parsed.data.otp,
    });

    if (!result.ok) {
      return NextResponse.json(
        { error: result.error },
        { status: result.statusCode }
      );
    }

    // Store single-use reset ticket ONLY in HttpOnly cookie (never in URL/localStorage)
    const res = NextResponse.json({ verified: true });
    res.cookies.set(RESET_TICKET_COOKIE, result.resetTicket, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 5 * 60,
    });
    return res;
  });
}
