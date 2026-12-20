import { createClient } from "@supabase/supabase-js";

function getSupabaseAdminEnv() {
  const url =
    process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ||
    process.env.SUPABASE_URL?.trim() ||
    "";
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || "";
  return { url, serviceKey };
}

export function isSupabaseAdminConfigured(): boolean {
  const { url, serviceKey } = getSupabaseAdminEnv();
  return Boolean(url && serviceKey);
}

/**
 * Server-only Supabase Admin client (uses SUPABASE_SERVICE_ROLE_KEY).
 * Never import this file from Client Components.
 */
export function createSupabaseAdminClient() {
  const { url, serviceKey } = getSupabaseAdminEnv();
  if (!url || !serviceKey) return null;
  return createClient(url, serviceKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
