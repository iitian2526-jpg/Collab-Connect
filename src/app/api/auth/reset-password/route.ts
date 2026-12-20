import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  DEMO_SESSION_COOKIE,
  RESET_TICKET_COOKIE,
} from "@/lib/auth/session";
import { withApiErrorBoundary } from "@/lib/security/api-guard";
import {
  completePasswordResetWithTicket,
  StrongPasswordSchema,
} from "@/lib/security/password-reset";
import {
  createSupabaseServerClient,
  isSupabaseServerConfigured,
} from "@/lib/supabase/server";

const ResetPasswordSchema = z.object({
  newPassword: StrongPasswordSchema,
});

export async function POST(req: NextRequest) {
  return withApiErrorBoundary(async () => {
    const raw = await req.json().catch(() => null);
    const parsed = ResetPasswordSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ??
            "Password does not meet strength requirements.",
        },
        { status: 400 }
      );
    }

    // Case 1: Active Supabase recovery session (via Email recovery link callback)
    if (isSupabaseServerConfigured()) {
      const supabase = await createSupabaseServerClient();
      if (supabase) {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (user) {
          const { error } = await supabase.auth.updateUser({
            password: parsed.data.newPassword,
          });
          if (error) {
            return NextResponse.json(
              { error: "Unable to update password. Request a new reset link." },
              { status: 400 }
            );
          }
          // Revoke current session/refresh tokens so user signs in fresh
          await supabase.auth.signOut({ scope: "global" }).catch(() => undefined);

          const res = NextResponse.json({
            ok: true,
            message: "Password updated and active sessions revoked. Please sign in.",
          });
          res.cookies.delete(RESET_TICKET_COOKIE);
          return res;
        }
      }
    }

    // Case 2: Verified HttpOnly OTP reset ticket
    const cookieStore = await cookies();
    const ticket = cookieStore.get(RESET_TICKET_COOKIE)?.value;
    if (!ticket) {
      return NextResponse.json(
        { error: "Verification required before resetting password." },
        { status: 401 }
      );
    }

    const result = await completePasswordResetWithTicket({
      ticket,
      newPassword: parsed.data.newPassword,
    });

    if (!result.ok) {
      return NextResponse.json(
        { error: result.error },
        { status: result.statusCode }
      );
    }

    const res = NextResponse.json({
      ok: true,
      message: "Password updated and previous sessions revoked. Please sign in.",
    });
    res.cookies.delete(RESET_TICKET_COOKIE);
    res.cookies.delete(DEMO_SESSION_COOKIE);
    return res;
  });
}
