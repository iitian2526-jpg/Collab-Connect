import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { mapSupabaseSignupError } from "@/lib/auth/signup-errors";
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
          errorCode: "VALIDATION_ERROR",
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
        {
          errorCode: "VALIDATION_ERROR",
          error: "Please enter a valid mobile number with country code.",
        },
        { status: 400 }
      );
    }

    if (isSupabaseServerConfigured()) {
      const supabase = await createSupabaseServerClient();
      if (!supabase) {
        return NextResponse.json(
          {
            errorCode: "AUTH_CONFIG_ERROR",
            error: "Authentication service unavailable.",
          },
          { status: 503 }
        );
      }

      const admin = createSupabaseAdminClient();
      const origin = new URL(req.url).origin;
      const cleanName = sanitizePlainText(parsed.data.fullName, 100);
      const email = parsed.data.email.trim().toLowerCase();

      // Pre-check optional phone uniqueness via admin client so duplicate phones
      // don't fail silently or create orphan auth.users rows.
      if (admin && phoneE164) {
        const { data: existingPhone, error: phoneLookupErr } = await admin
          .from("profiles")
          .select("id")
          .eq("phone_e164", phoneE164)
          .maybeSingle();

        if (phoneLookupErr) {
          const mapped = mapSupabaseSignupError({
            message: phoneLookupErr.message,
            code: phoneLookupErr.code,
          });
          if (mapped.errorCode === "AUTH_CONFIG_ERROR") {
            return NextResponse.json(
              { errorCode: mapped.errorCode, error: mapped.error },
              { status: mapped.status }
            );
          }
        } else if (existingPhone) {
          return NextResponse.json(
            {
              errorCode: "DUPLICATE_PHONE",
              error:
                "This mobile number is already registered to another account. Sign in or use a different number.",
            },
            { status: 409 }
          );
        }
      }

      // Store phone_e164 in user_metadata only (never top-level `phone`), so optional
      // phone recovery never triggers or blocks on SMS OTP provider configuration.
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
        console.error("[signup] supabase auth error", {
          code: error.code ?? null,
          status: error.status ?? null,
        });
        const mapped = mapSupabaseSignupError(error);
        return NextResponse.json(
          { errorCode: mapped.errorCode, error: mapped.error },
          { status: mapped.status }
        );
      }

      // When email-enumeration protection is enabled, Supabase returns a user with
      // an empty identities array instead of an error for an already-registered email.
      if (
        data.user &&
        Array.isArray(data.user.identities) &&
        data.user.identities.length === 0
      ) {
        return NextResponse.json(
          {
            errorCode: "ALREADY_REGISTERED",
            error:
              "An account with this email already exists. Please sign in or reset your password.",
          },
          { status: 409 }
        );
      }

      if (data.user) {
        const profileClient = admin ?? supabase;
        const { error: profileError } = await profileClient
          .from("profiles")
          .upsert(
            {
              id: data.user.id,
              role: parsed.data.role,
              full_name: cleanName,
              email,
              phone_e164: phoneE164,
              ai_personalization_opt_in: parsed.data.aiPersonalizationOptIn,
            },
            { onConflict: "id" }
          );

        if (profileError) {
          console.error("[signup] profile upsert error", {
            code: profileError.code ?? null,
          });
          if (
            profileError.code === "23505" &&
            profileError.message?.toLowerCase().includes("phone")
          ) {
            return NextResponse.json(
              {
                errorCode: "DUPLICATE_PHONE",
                error:
                  "This mobile number is already registered to another account. Sign in or use a different number.",
              },
              { status: 409 }
            );
          }
          // Only fail if admin client is configured (since anon client lacks session before email confirmation)
          if (admin) {
            const mapped = mapSupabaseSignupError({
              message: profileError.message,
              code: profileError.code,
              status: 500,
            });
            return NextResponse.json(
              { errorCode: mapped.errorCode, error: mapped.error },
              { status: mapped.status }
            );
          }
        } else if (admin || data.session) {
          if (parsed.data.role === "creator") {
            await profileClient
              .from("creator_profiles")
              .upsert({ user_id: data.user.id }, { onConflict: "user_id" });
          } else {
            await profileClient
              .from("brand_profiles")
              .upsert(
                { user_id: data.user.id, company_name: cleanName },
                { onConflict: "user_id" }
              );
          }
        }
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
