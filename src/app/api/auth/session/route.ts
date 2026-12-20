import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  DEMO_SESSION_COOKIE,
  encodeSessionPayload,
  getCurrentUser,
  isDemoModeEnabled,
} from "@/lib/auth/session";
import { getStore } from "@/lib/data/store";
import {
  createSupabaseServerClient,
  isSupabaseServerConfigured,
} from "@/lib/supabase/server";

const DemoSessionSchema = z.object({
  userId: z.string().min(1).max(64),
});

export async function GET() {
  const user = await getCurrentUser();
  if (!user && !isDemoModeEnabled()) {
    return NextResponse.json({ user: null, demoMode: false });
  }
  const active = user ?? (isDemoModeEnabled() ? getStore().users[0] : null);
  return NextResponse.json({
    demoMode: isDemoModeEnabled(),
    user: active
      ? {
          id: active.id,
          role: active.role,
          fullName: active.fullName,
          location: active.location,
          languages: active.languages,
          planTier: active.planTier,
          aiPersonalizationOptIn: active.aiPersonalizationOptIn,
        }
      : null,
  });
}

export async function POST(req: NextRequest) {
  if (!isDemoModeEnabled()) {
    return NextResponse.json(
      { error: "Demo persona switching is disabled in production." },
      { status: 403 }
    );
  }

  const raw = await req.json().catch(() => null);
  const parsed = DemoSessionSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid userId payload" }, { status: 400 });
  }

  const store = getStore();
  const target = store.users.find((u) => u.id === parsed.data.userId);
  if (!target) {
    return NextResponse.json({ error: "Invalid user account" }, { status: 400 });
  }

  const signedToken = encodeSessionPayload(
    target.id,
    target.sessionVersion ?? 1
  );
  const res = NextResponse.json({
    user: {
      id: target.id,
      role: target.role,
      fullName: target.fullName,
      planTier: target.planTier,
    },
  });
  res.cookies.set(DEMO_SESSION_COOKIE, signedToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
  return res;
}

export async function DELETE() {
  if (isSupabaseServerConfigured()) {
    const supabase = await createSupabaseServerClient();
    await supabase?.auth.signOut().catch(() => undefined);
  }
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(DEMO_SESSION_COOKIE);
  return res;
}
