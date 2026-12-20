import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { recordAudit } from "@/lib/ai/guardrails";
import { getRecommendationQualityMetrics } from "@/lib/ai/services/learning-service";
import { getStore } from "@/lib/data/store";
import { getIntegrationStatus } from "@/lib/data/supabase-sync";
import { requireUser, withApiErrorBoundary } from "@/lib/security/api-guard";

const AdminUpdateSchema = z.object({
  aiEnabled: z.boolean().optional(),
  featureFlags: z
    .object({
      discovery: z.boolean(),
      profileBuilder: z.boolean(),
      campaignAssistant: z.boolean(),
      proposalAssistant: z.boolean(),
      collaborationAssistant: z.boolean(),
      responsibleLearning: z.boolean(),
    })
    .partial()
    .optional(),
  matchingWeights: z
    .object({
      niche: z.number().min(0).max(50),
      location: z.number().min(0).max(50),
      language: z.number().min(0).max(50),
      platform: z.number().min(0).max(50),
      budget: z.number().min(0).max(50),
      engagement: z.number().min(0).max(50),
      portfolio: z.number().min(0).max(50),
      availability: z.number().min(0).max(50),
    })
    .partial()
    .optional(),
  freeDailyLimit: z.number().int().min(0).max(1000).optional(),
  premiumDailyLimit: z.number().int().min(0).max(5000).optional(),
  premiumOnlyFeatures: z.array(z.string().max(40)).optional(),
});

export async function GET() {
  return withApiErrorBoundary(async () => {
    const auth = await requireUser(["admin"]);
    if (!auth.ok) return auth.response;

    const store = getStore();
    return NextResponse.json({
      settings: store.aiSettings,
      integrations: getIntegrationStatus(),
      metrics: getRecommendationQualityMetrics(),
      usageLogs: store.aiUsageLogs.slice(0, 30),
      auditLogs: store.aiAuditLogs.slice(0, 30),
      feedback: store.aiFeedback.slice(0, 20),
      reports: store.reports.slice(0, 20),
    });
  });
}

export async function PATCH(req: NextRequest) {
  return withApiErrorBoundary(async () => {
    const auth = await requireUser(["admin"]);
    if (!auth.ok) return auth.response;

    const raw = await req.json().catch(() => null);
    const parsed = AdminUpdateSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid admin AI configuration" },
        { status: 400 }
      );
    }

    const store = getStore();
    const s = store.aiSettings;

    if (typeof parsed.data.aiEnabled === "boolean") {
      s.aiEnabled = parsed.data.aiEnabled;
    }
    if (parsed.data.featureFlags) {
      s.featureFlags = { ...s.featureFlags, ...parsed.data.featureFlags };
    }
    if (parsed.data.matchingWeights) {
      s.matchingWeights = { ...s.matchingWeights, ...parsed.data.matchingWeights };
    }
    if (typeof parsed.data.freeDailyLimit === "number") {
      s.freeDailyLimit = parsed.data.freeDailyLimit;
    }
    if (typeof parsed.data.premiumDailyLimit === "number") {
      s.premiumDailyLimit = parsed.data.premiumDailyLimit;
    }
    if (Array.isArray(parsed.data.premiumOnlyFeatures)) {
      s.premiumOnlyFeatures = parsed.data.premiumOnlyFeatures;
    }
    s.updatedAt = new Date().toISOString();

    recordAudit(auth.user.id, "ai.admin.settings_updated", "ai_settings", "1", {
      aiEnabled: s.aiEnabled,
      freeDailyLimit: s.freeDailyLimit,
      premiumDailyLimit: s.premiumDailyLimit,
    });

    return NextResponse.json({ settings: s });
  });
}
