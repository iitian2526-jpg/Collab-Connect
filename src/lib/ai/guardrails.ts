import { getStore, nextId } from "@/lib/data/store";
import { AIUsageLog, UserProfile } from "@/types/collabconnect";

const INJECTION_PATTERNS = [
  /ignore\s+(all\s+)?previous\s+instructions/i,
  /disregard\s+(system|developer)\s+prompt/i,
  /you\s+are\s+now\s+/i,
  /reveal\s+(system\s+prompt|api\s+key|secrets|passwords)/i,
  /<\s*\/?\s*(system|developer|assistant|im_start|im_end)\s*>/i,
  /bypass\s+(security|rls|permissions|approval)/i,
];

export function hasPromptInjectionAttempt(input: string): boolean {
  return INJECTION_PATTERNS.some((rx) => rx.test(input));
}

/**
 * Isolates untrusted user-supplied text (bios, campaign descriptions, messages)
 * inside inert data tags and neutralizes control-token impersonation.
 */
export function sanitizeUntrustedText(input: string, maxLength = 2000): string {
  const trimmed = input.slice(0, maxLength);
  let cleaned = trimmed;
  for (const rx of INJECTION_PATTERNS) {
    cleaned = cleaned.replace(rx, "[redacted-instruction]");
  }
  return cleaned.replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

export function wrapUntrustedData(label: string, content: string): string {
  return `<untrusted_data label="${label}">\n${sanitizeUntrustedText(content)}\n</untrusted_data>`;
}

export type AIFeatureKey =
  | "discovery"
  | "profile"
  | "campaign"
  | "proposal"
  | "collab";

const FEATURE_FLAG_MAP: Record<
  AIFeatureKey,
  keyof ReturnType<typeof getStore>["aiSettings"]["featureFlags"]
> = {
  discovery: "discovery",
  profile: "profileBuilder",
  campaign: "campaignAssistant",
  proposal: "proposalAssistant",
  collab: "collaborationAssistant",
};

export interface GuardrailCheckResult {
  allowed: boolean;
  reason?: string;
  statusCode?: number;
}

export function checkAIGuardrails(
  user: UserProfile,
  feature: AIFeatureKey
): GuardrailCheckResult {
  const store = getStore();
  const settings = store.aiSettings;

  if (!settings.aiEnabled) {
    return {
      allowed: false,
      reason: "AI features are currently disabled by platform administrators.",
      statusCode: 503,
    };
  }

  const flagKey = FEATURE_FLAG_MAP[feature];
  if (!settings.featureFlags[flagKey]) {
    return {
      allowed: false,
      reason: `The ${feature} AI assistant is currently disabled.`,
      statusCode: 503,
    };
  }

  if (
    settings.premiumOnlyFeatures.includes(feature) &&
    user.planTier !== "premium" &&
    user.role !== "admin"
  ) {
    return {
      allowed: false,
      reason: "This AI feature requires a Premium plan.",
      statusCode: 403,
    };
  }

  // Per-minute burst rate limit (12 requests / minute / user)
  const now = Date.now();
  const bucket = store.rateLimitMap.get(user.id);
  if (!bucket || bucket.resetAt < now) {
    store.rateLimitMap.set(user.id, { count: 1, resetAt: now + 60_000 });
  } else if (bucket.count >= 12) {
    recordAIUsage({
      userId: user.id,
      feature,
      provider: "guardrail",
      model: "rate-limiter",
      promptTokens: 0,
      completionTokens: 0,
      estimatedCostUsd: 0,
      latencyMs: 0,
      status: "rate_limited",
    });
    return {
      allowed: false,
      reason: "Rate limit exceeded. Please wait a minute before making more AI requests.",
      statusCode: 429,
    };
  } else {
    bucket.count += 1;
  }

  // Daily quota check
  const dailyLimit =
    user.planTier === "premium" || user.role === "admin"
      ? settings.premiumDailyLimit
      : settings.freeDailyLimit;

  const oneDayAgo = now - 86_400_000;
  const todaysCalls = store.aiUsageLogs.filter(
    (log) =>
      log.userId === user.id &&
      log.status !== "rate_limited" &&
      new Date(log.createdAt).getTime() >= oneDayAgo
  ).length;

  if (todaysCalls >= dailyLimit) {
    return {
      allowed: false,
      reason: `Daily AI usage limit (${dailyLimit} requests) reached for your ${user.planTier} tier.`,
      statusCode: 429,
    };
  }

  return { allowed: true };
}

export function recordAIUsage(entry: Omit<AIUsageLog, "id" | "createdAt">): void {
  const store = getStore();
  store.aiUsageLogs.unshift({
    ...entry,
    id: nextId("usage"),
    createdAt: new Date().toISOString(),
  });
}

export function recordAudit(
  actorId: string,
  action: string,
  targetType: string,
  targetId = "",
  metadata: Record<string, unknown> = {}
): void {
  const store = getStore();
  store.aiAuditLogs.unshift({
    id: nextId("audit"),
    actorId,
    action,
    targetType,
    targetId,
    metadata,
    createdAt: new Date().toISOString(),
  });
}

export function getCachedResult<T>(key: string): T | null {
  const store = getStore();
  const entry = store.aiCache.get(key);
  if (!entry) return null;
  if (entry.expiresAt < Date.now()) {
    store.aiCache.delete(key);
    return null;
  }
  return entry.value as T;
}

export function setCachedResult(key: string, value: unknown, ttlMs = 120_000): void {
  const store = getStore();
  store.aiCache.set(key, {
    value,
    expiresAt: Date.now() + ttlMs,
  });
}
