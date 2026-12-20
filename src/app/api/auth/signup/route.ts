import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { isDemoModeEnabled } from "@/lib/auth/session";
import { withApiErrorBoundary } from "@/lib/security/api-guard";
import {
  normalizeE164Phone,
  StrongPasswordSchema,
} from "@/lib/security/password-reset";
import { checkApiRateLimit } from "@/lib/security/rate-limit";
import { sanitizePlainText } from "@/lib/security/sanitize";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import {
  createSupabaseServerClient,
  getMissingSupabaseEnvVars,
  isSupabaseServerConfigured,
} from "@/lib/supabase/server";

const SignupSchema = z.object({
  role: z.enum(["creator", "brand"]),
  fullName: z.string().min(2).max(100),
  email: z.string().email().max(160),
  password: StrongPasswordSchema,
  countryCode: z.string().max(6).optional(),
  phoneNumber: z.string().max(20).optional(),
  aiPersonalizationOptIn: z.boolean().default(true),
});

export async function POST(req: NextRequest) {
  return withApiErrorBoundary(async () => {
    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      req.headers.get("x-real-ip") ||
      "local";

    const ipRate = await checkApiRateLimit(`rl:signup:ip:${ip}`, 10, 900);
    if (!ipRate.allowed) {
      return NextResponse.json(
        { error: "Too many signup attempts. Please try again later." },
        { status: 429 }
      );
    }

    const raw = await req.json().catch(() => null);
    const parsed = SignupSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ?? "Invalid registration details.",
        },
        { status: 400 }
      );
    }

    const phoneE164 =
      parsed.data.phoneNumber && parsed.data.phoneNumber.trim()
        ? normalizeE164Phone(
            parsed.data.countryCode ?? "+91",
            parsed.data.phoneNumber
          )
        : null;

    if (parsed.data.phoneNumber?.trim() && !phoneE164) {
      return NextResponse.json(
        { error: "Please enter a valid mobile number with country code." },
        { status: 400 }
      );
    }

    if (isSupabaseServerConfigured()) {
      const supabase = await createSupabaseServerClient();
      if (!supabase) {
        return NextResponse.json(
          { error: "Authentication service unavailable." },
          { status: 503 }
        );
      }

      const origin = new URL(req.url).origin;
      const cleanName = sanitizePlainText(parsed.data.fullName, 100);
      const email = parsed.data.email.trim().toLowerCase();

      const { data, error } = await supabase.auth.signUp({
        email,
        password: parsed.data.password,
        options: {
          emailRedirectTo: `${origin}/auth/callback?next=${
            parsed.data.role === "creator" ? "/ai-profile" : "/ai-finder"
          }`,
          data: {
            role: parsed.data.role,
            full_name: cleanName,
            phone_e164: phoneE164,
            ai_personalization_opt_in: parsed.data.aiPersonalizationOptIn,
          },
        },
      });

      if (error) {
        const alreadyRegistered = error.message
          ?.toLowerCase()
          .includes("already registered");
        return NextResponse.json(
          {
            error: alreadyRegistered
              ? "An account with this email already exists. Please sign in or reset your password."
              : "Could not complete registration. Check details or sign in.",
          },
          { status: 400 }
        );
      }

      if (data.user) {
        const admin = createSupabaseAdminClient();
        const profileClient = admin ?? supabase;
        await profileClient.from("profiles").upsert({
          id: data.user.id,
          role: parsed.data.role,
          full_name: cleanName,
          email,
          phone_e164: phoneE164,
          ai_personalization_opt_in: parsed.data.aiPersonalizationOptIn,
        });
      }

      return NextResponse.json(
        {
          ok: true,
          message:
            "Account created. Check your email inbox to verify your account before signing in.",
        },
        { status: 201 }
      );
    }

    if (!isDemoModeEnabled()) {
      const missing = getMissingSupabaseEnvVars();
      return NextResponse.json(
        {
          error: `Supabase registration is not configured: missing ${missing.join(
            ", "
          )}. Add them in Vercel Project Settings -> Environment Variables (or .env.local) and redeploy.`,
          missingEnvVars: missing,
        },
        { status: 503 }
      );
    }

    return NextResponse.json(
      {
        ok: true,
        demoMode: true,
        message:
          "Demo mode active: configure Supabase env vars for live email/mobile registration, or use Quick Role Switch on Login.",
      },
      { status: 200 }
    );
  });
}
