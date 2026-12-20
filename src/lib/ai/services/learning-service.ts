import { getStore, nextId } from "@/lib/data/store";
import { AIRecommendationFeedback, SignalType, UserProfile } from "@/types/collabconnect";

export function recordPlatformSignal(
  user: UserProfile,
  signalType: SignalType,
  params: { creatorId?: string; campaignId?: string; metadata?: Record<string, unknown> }
): boolean {
  const store = getStore();
  if (!user.aiPersonalizationOptIn || !store.aiSettings.featureFlags.responsibleLearning) {
    return false;
  }

  store.aiSignals.push({
    id: nextId("sig"),
    actorId: user.id,
    actorRole: user.role,
    signalType,
    creatorId: params.creatorId,
    campaignId: params.campaignId,
    metadata: params.metadata ?? {},
    createdAt: new Date().toISOString(),
  });
  return true;
}

export function submitRecommendationFeedback(
  user: UserProfile,
  input: {
    contextType: AIRecommendationFeedback["contextType"];
    targetId: string;
    rating: "helpful" | "inaccurate";
    reason: string;
  }
): AIRecommendationFeedback {
  const store = getStore();
  const feedback: AIRecommendationFeedback = {
    id: nextId("fb"),
    userId: user.id,
    contextType: input.contextType,
    targetId: input.targetId,
    rating: input.rating,
    reason: input.reason.slice(0, 500),
    status: "open",
    createdAt: new Date().toISOString(),
  };
  store.aiFeedback.unshift(feedback);
  return feedback;
}

export function getRecommendationQualityMetrics() {
  const store = getStore();
  const countsBySignal: Record<SignalType, number> = {
    search: 0,
    profile_visit: 0,
    shortlist: 0,
    contact: 0,
    application: 0,
    accepted: 0,
    completed: 0,
  };
  for (const sig of store.aiSignals) {
    countsBySignal[sig.signalType] += 1;
  }

  const helpfulCount = store.aiFeedback.filter((f) => f.rating === "helpful").length;
  const inaccurateCount = store.aiFeedback.filter((f) => f.rating === "inaccurate").length;
  const totalFeedback = helpfulCount + inaccurateCount;

  return {
    countsBySignal,
    helpfulCount,
    inaccurateCount,
    satisfactionRate:
      totalFeedback > 0 ? Math.round((helpfulCount / totalFeedback) * 100) : 100,
    totalUsageRequests: store.aiUsageLogs.length,
    totalEstimatedCostUsd: Number(
      store.aiUsageLogs.reduce((sum, l) => sum + l.estimatedCostUsd, 0).toFixed(6)
    ),
    fallbackCount: store.aiUsageLogs.filter((l) => l.status === "fallback").length,
  };
}
