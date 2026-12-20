import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { withApiErrorBoundary } from "@/lib/security/api-guard";
import { requestPasswordReset } from "@/lib/security/password-reset";

const EmailResetReqSchema = z.object({
  email: z.string().email().max(160),
});

export async function POST(req: NextRequest) {
  return withApiErrorBoundary(async () => {
    const raw = await req.json().catch(() => null);
    const parsed = EmailResetReqSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      req.headers.get("x-real-ip") ||
      "local";

    const result = await requestPasswordReset({
      channel: "email",
      identifier: parsed.data.email,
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
      message: result.message,
      providerConfigured: result.providerConfigured,
    });
  });
}
