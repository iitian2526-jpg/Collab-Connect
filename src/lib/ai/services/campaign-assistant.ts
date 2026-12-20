import { executeStructuredAI } from "@/lib/ai/provider";
import {
  checkAIGuardrails,
  recordAIUsage,
  wrapUntrustedData,
} from "@/lib/ai/guardrails";
import {
  CampaignGenerationOutput,
  CampaignGenerationOutputSchema,
} from "@/lib/ai/schemas";
import { getStore } from "@/lib/data/store";
import { UserProfile } from "@/types/collabconnect";

export async function generateCampaignDraft(
  user: UserProfile,
  idea: string
): Promise<
  | {
      ok: true;
      draft: CampaignGenerationOutput;
      provider: string;
      usedFallback: boolean;
      notice: string;
    }
  | { ok: false; error: string; statusCode: number }
> {
  if (user.role !== "brand" && user.role !== "admin") {
    return {
      ok: false,
      error: "Only brand accounts can use the AI Campaign Assistant.",
      statusCode: 403,
    };
  }

  const guardrail = checkAIGuardrails(user, "campaign");
  if (!guardrail.allowed) {
    return {
      ok: false,
      error: guardrail.reason ?? "Campaign assistant unavailable",
      statusCode: guardrail.statusCode ?? 503,
    };
  }

  const store = getStore();
  const startedAt = Date.now();

  // Platform-data budget guidance based on real creator starting prices
  const prices = store.creators
    .map((c) => c.startingPrice)
    .filter((p): p is number => typeof p === "number" && p > 0)
    .sort((a, b) => a - b);

  const suggestedMin = prices.length > 0 ? prices[0] : 3500;
  const suggestedMax =
    prices.length > 2 ? prices[Math.min(prices.length - 1, 3)] : 7500;

  const deterministicFallback = (): CampaignGenerationOutput => {
    const lower = idea.toLowerCase();
    const platforms: string[] = [];
    if (lower.includes("youtube")) platforms.push("YouTube");
    if (lower.includes("instagram") || platforms.length === 0) platforms.push("Instagram");
    if (lower.includes("linkedin")) platforms.push("LinkedIn");

    const languages: string[] = [];
    if (lower.includes("hindi")) languages.push("Hindi");
    if (lower.includes("marathi")) languages.push("Marathi");
    if (lower.includes("english") || languages.length === 0) languages.push("English");

    const category =
      lower.includes("tech") || lower.includes("gadget") || lower.includes("earbud")
        ? "Technology & Gadgets"
        : lower.includes("lifestyle")
          ? "Lifestyle & Wellness"
          : "Creator Partnership";

    const locationMatch = idea.match(/\b(Maharashtra|Pune|Mumbai|Nagpur|Bengaluru|India)\b/i);
    const targetLocation = locationMatch ? locationMatch[1] : "India";

    return {
      title: `${category} Creator Campaign — ${targetLocation}`,
      description: `Partner with authentic ${category.toLowerCase()} creators to showcase: ${idea.trim().slice(0, 180)}`,
      brief: `Campaign Objective & Story: ${idea.trim()}. Creators should demonstrate real product use cases in natural settings and include clear disclosure.`,
      category,
      requiredPlatforms: platforms,
      deliverables: [
        `1 ${platforms[0]} Short Video / Reel (45-60s)`,
        "2 Story Frames with trackable link",
      ],
      contentRequirements:
        "Clear audio, authentic hands-on demo, #Ad / #Collaboration disclosure, and draft review prior to posting.",
      budgetGuidance: {
        min: suggestedMin,
        max: suggestedMax,
        rationale: `Derived from ${prices.length} real creator starting rates currently listed on CollabConnect (₹${suggestedMin.toLocaleString("en-IN")} – ₹${suggestedMax.toLocaleString("en-IN")}).`,
      },
      timeline: "14 days (Day 1-3 brief & shipping, Day 4-9 draft review, Day 10-14 publish)",
      selectionCriteria: `Relevant ${category} portfolio, consistent audience engagement, and ${languages.join("/")} communication clarity.`,
      targetLocation,
      preferredLanguages: languages,
      objective: "Product awareness and qualified audience engagement",
    };
  };

  const result = await executeStructuredAI<CampaignGenerationOutput>({
    systemPrompt:
      "You are a Campaign Assistant for brands. Convert the brand's raw idea into a structured campaign draft. Ground budget guidance in the provided platform price statistics. Never promise guaranteed sales or publish automatically.",
    userPrompt: [
      wrapUntrustedData("brand_idea", idea),
      `Platform creator price range (INR): min=${suggestedMin}, median_upper=${suggestedMax}, sample_count=${prices.length}`,
    ].join("\n"),
    schema: CampaignGenerationOutputSchema,
    deterministicFallback,
  });

  recordAIUsage({
    userId: user.id,
    feature: "campaign",
    provider: result.provider,
    model: result.model,
    promptTokens: result.promptTokens,
    completionTokens: result.completionTokens,
    estimatedCostUsd: result.estimatedCostUsd,
    latencyMs: Date.now() - startedAt,
    status: result.usedFallback ? "fallback" : "success",
  });

  return {
    ok: true,
    draft: result.data,
    provider: result.provider,
    usedFallback: result.usedFallback,
    notice:
      "AI-Generated Campaign Draft — Brand review and explicit approval are required before publishing.",
  };
}
