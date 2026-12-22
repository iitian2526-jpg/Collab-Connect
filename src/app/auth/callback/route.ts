import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET(req: NextRequest) {
  const { searchParams, origin } = new URL(req.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/";
  const safeNext = next.startsWith("/") && !next.startsWith("//") ? next : "/";

  if (code) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const { data, error } = await supabase.auth.exchangeCodeForSession(code);
      if (!error) {
        const user = data.user;
        if (user?.email) {
          const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
          const role = meta.role === "brand" ? "brand" : "creator";
          const fullName =
            typeof meta.full_name === "string" && meta.full_name.trim()
              ? meta.full_name.trim()
              : "CollabConnect User";
          const phoneE164 =
            typeof meta.phone_e164 === "string" && meta.phone_e164.trim()
              ? meta.phone_e164.trim()
              : null;
          const aiOptIn =
            typeof meta.ai_personalization_opt_in === "boolean"
              ? meta.ai_personalization_opt_in
              : true;

          await supabase.from("profiles").upsert(
            {
              id: user.id,
              role,
              full_name: fullName,
              email: user.email.toLowerCase(),
              phone_e164: phoneE164,
              ai_personalization_opt_in: aiOptIn,
            },
            { onConflict: "id" }
          );

          if (role === "creator") {
            await supabase
              .from("creator_profiles")
              .upsert({ user_id: user.id }, { onConflict: "user_id" });
          } else {
            await supabase
              .from("brand_profiles")
              .upsert(
                { user_id: user.id, company_name: fullName },
                { onConflict: "user_id" }
              );
          }
        }
        return NextResponse.redirect(`${origin}${safeNext}`);
      }
    }
  }

  return NextResponse.redirect(`${origin}/login?error=auth_callback_failed`);
}
