import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  DEMO_SESSION_COOKIE,
  encodeSessionPayload,
  isDemoModeEnabled,
} from "@/lib/auth/session";
import { getStore } from "@/lib/data/store";
import { withApiErrorBoundary } from "@/lib/security/api-guard";
import { hashIdentifier, verifyPassword } from "@/lib/security/crypto";
import { checkApiRateLimit } from "@/lib/security/rate-limit";
import {
  createSupabaseServerClient,
  getMissingSupabaseEnvVars,
  isSupabaseServerConfigured,
} from "@/lib/supabase/server";

const LoginSchema = z.object({
  email: z.string().email().max(160),
  password: z.string().min(8, "Password must be at least 8 characters.").max(128),
});

export async function POST(req: NextRequest) {
  return withApiErrorBoundary(async () => {
    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      req.headers.get("x-real-ip") ||
      "local";

    const ipRate = await checkApiRateLimit(`rl:login:ip:${ip}`, 20, 900);
    if (!ipRate.allowed) {
      return NextResponse.json(
        { error: "Too many sign-in attempts. Please wait and try again." },
        { status: 429 }
      );
    }

    const raw = await req.json().catch(() => null);
    const parsed = LoginSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 400 }
      );
    }

    const email = parsed.data.email.trim().toLowerCase();
    const idHash = hashIdentifier(`login:${email}`);
    const idRate = await checkApiRateLimit(`rl:login:id:${idHash}`, 8, 900);
    if (!idRate.allowed) {
      return NextResponse.json(
        { error: "Account temporarily rate-limited. Try again in 15 minutes." },
        { status: 429 }
      );
    }

    // 1. Live Supabase Auth (sets HttpOnly cookies server-side via @supabase/ssr)
    if (isSupabaseServerConfigured()) {
      const supabase = await createSupabaseServerClient();
      if (!supabase) {
        return NextResponse.json(
          { error: "Authentication service unavailable." },
          { status: 503 }
        );
      }

      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password: parsed.data.password,
      });

      if (error || !data.user) {
        return NextResponse.json(
          { error: "Invalid email or password." },
          { status: 401 }
        );
      }

      const { data: profile } = await supabase
        .from("profiles")
        .select("id, role, full_name")
        .eq("id", data.user.id)
        .single();

      return NextResponse.json({
        authenticated: true,
        user: {
          id: data.user.id,
          role: profile?.role ?? "creator",
          fullName: profile?.full_name ?? "CollabConnect User",
        },
      });
    }

    // 2. Demo mode fallback (verifies scrypt hash if user set/reset password, or allows demo password check)
    if (!isDemoModeEnabled()) {
      const missing = getMissingSupabaseEnvVars();
      return NextResponse.json(
        {
          error: `Authentication provider is not configured: missing ${missing.join(
            ", "
          )}. Add them in Vercel Project Settings -> Environment Variables (or .env.local) and redeploy.`,
          missingEnvVars: missing,
        },
        { status: 503 }
      );
    }

    const store = getStore();
    const user = store.users.find((u) => u.email.toLowerCase() === email);
    if (!user) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    if (user.passwordHash && !verifyPassword(parsed.data.password, user.passwordHash)) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    const token = encodeSessionPayload(user.id, user.sessionVersion ?? 1);
    const res = NextResponse.json({
      authenticated: true,
      user: {
        id: user.id,
        role: user.role,
        fullName: user.fullName,
      },
    });
    res.cookies.set(DEMO_SESSION_COOKIE, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    return res;
  });
}
