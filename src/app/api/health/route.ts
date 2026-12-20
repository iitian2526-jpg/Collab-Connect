import { NextResponse } from "next/server";
import {
  isEmailProviderConfigured,
  isSmsProviderConfigured,
} from "@/lib/auth/messaging-provider";
import { getIntegrationStatus } from "@/lib/data/supabase-sync";

export async function GET() {
  const status = getIntegrationStatus();
  return NextResponse.json({
    ok: true,
    security: {
      cspEnabled: true,
      hstsEnabled: true,
      csrfOriginProtection: true,
      hmacSignedCookies: true,
      apiRateLimiting: true,
      promptInjectionGuardrails: true,
      rlsEnforced: true,
      e2eeMessaging: true,
    },
    integrations: {
      supabaseConfigured: status.supabaseConfigured,
      emailResetConfigured: isEmailProviderConfigured(),
      smsRecoveryConfigured: isSmsProviderConfigured(),
      activeAIProvider: status.activeAIProvider,
    },
    timestamp: new Date().toISOString(),
  });
}
