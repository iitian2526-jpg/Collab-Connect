import { cookies } from "next/headers";
import { getStore } from "@/lib/data/store";
import {
  signSessionValue,
  verifySignedSessionValue,
} from "@/lib/security/crypto";
import {
  createSupabaseServerClient,
  isSupabaseServerConfigured,
} from "@/lib/supabase/server";
import { UserProfile } from "@/types/collabconnect";

export const DEMO_SESSION_COOKIE = "cc_demo_user_id";
export const RESET_TICKET_COOKIE = "cc_reset_ticket";

export function isDemoModeEnabled(): boolean {
  if (process.env.ENABLE_DEMO_MODE === "true") return true;
  if (process.env.ENABLE_DEMO_MODE === "false") return false;
  return process.env.NODE_ENV !== "production" && !isSupabaseServerConfigured();
}

export function encodeSessionPayload(userId: string, sessionVersion = 1): string {
  return signSessionValue(`${userId}:${sessionVersion}`);
}

export function decodeSessionPayload(
  token: string
): { userId: string; sessionVersion: number } | null {
  const verified = verifySignedSessionValue(token);
  if (!verified) return null;
  const colonIdx = verified.lastIndexOf(":");
  if (colonIdx <= 0) {
    return { userId: verified, sessionVersion: 1 };
  }
  const userId = verified.slice(0, colonIdx);
  const ver = Number(verified.slice(colonIdx + 1));
  return {
    userId,
    sessionVersion: Number.isFinite(ver) ? ver : 1,
  };
}

export async function getCurrentUser(): Promise<UserProfile | null> {
  const store = getStore();

  const supabase = await createSupabaseServerClient();
  if (supabase) {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        const { data: profile } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", user.id)
          .single();
        if (profile) {
          return {
            id: profile.id,
            role: profile.role,
            fullName: profile.full_name,
            email: profile.email,
            phoneE164: profile.phone_e164 ?? undefined,
            sessionVersion: profile.session_version ?? 1,
            avatarUrl: profile.avatar_url ?? undefined,
            location: profile.location ?? "",
            languages: profile.languages ?? [],
            planTier: profile.plan_tier ?? "free",
            aiPersonalizationOptIn: profile.ai_personalization_opt_in ?? true,
            createdAt: profile.created_at,
          };
        }
      }
    } catch {
      // Fall through only if demo mode is enabled
    }
  }

  if (!isDemoModeEnabled()) {
    return null;
  }

  try {
    const cookieStore = await cookies();
    const rawCookie = cookieStore.get(DEMO_SESSION_COOKIE)?.value;
    if (rawCookie) {
      const decoded = decodeSessionPayload(rawCookie);
      if (decoded) {
        const found = store.users.find((u) => u.id === decoded.userId);
        if (
          found &&
          (found.sessionVersion ?? 1) === decoded.sessionVersion
        ) {
          return found;
        }
      }
    }
  } catch {
    return null;
  }

  return null;
}

export async function requireAuthenticatedUser(): Promise<UserProfile | null> {
  const user = await getCurrentUser();
  if (user) return user;
  if (isDemoModeEnabled()) {
    return getStore().users[0];
  }
  return null;
}

export async function getUserOrNullForUI(): Promise<UserProfile | null> {
  const user = await getCurrentUser();
  if (user) return user;
  return isDemoModeEnabled() ? getStore().users[0] : null;
}
