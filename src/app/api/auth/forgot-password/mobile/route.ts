import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { isSmsProviderConfigured } from "@/lib/auth/messaging-provider";
import { withApiErrorBoundary } from "@/lib/security/api-guard";
import {
  normalizeE164Phone,
  requestPasswordReset,
} from "@/lib/security/password-reset";

const MobileOtpReqSchema = z.object({
  countryCode: z.string().min(1).max(6),
  phoneNumber: z.string().min(6).max(20),
});

export async function POST(req: NextRequest) {
  return withApiErrorBoundary(async () => {
    if (process.env.NODE_ENV === "production" && !isSmsProviderConfigured()) {
      return NextResponse.json(
        {
          error:
            "Mobile SMS recovery is not enabled yet in this environment. Please use Email Reset instead.",
          smsConfigured: false,
        },
        { status: 503 }
      );
    }

    const raw = await req.json().catch(() => null);
    const parsed = MobileOtpReqSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please enter a valid country code and mobile number." },
        { status: 400 }
      );
    }

    const phoneE164 = normalizeE164Phone(
      parsed.data.countryCode,
      parsed.data.phoneNumber
    );
    if (!phoneE164) {
      return NextResponse.json(
        { error: "Invalid mobile number format. Use digits with country code." },
        { status: 400 }
      );
    }

    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      req.headers.get("x-real-ip") ||
      "local";

    const result = await requestPasswordReset({
      channel: "sms",
      identifier: phoneE164,
      ip,
      redirectBaseUrl: new URL(req.url).origin,
    });

    if (!result.ok) {
      return NextResponse.json(
        {
          error: result.message,
          cooldownRemainingSec: result.cooldownRemainingSec,
        },
        { status: result.statusCode }
      );
    }

    return NextResponse.json({
      ok: true,
      normalizedPhone: phoneE164,
      message: result.message,
      providerConfigured: result.providerConfigured,
    });
  });
}
