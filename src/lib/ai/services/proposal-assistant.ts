import { executeStructuredAI } from "@/lib/ai/provider";
import {
  checkAIGuardrails,
  recordAIUsage,
  wrapUntrustedData,
} from "@/lib/ai/guardrails";
import {
  ProposalGenerationOutput,
  ProposalGenerationOutputSchema,
} from "@/lib/ai/schemas";
import { getStore } from "@/lib/data/store";
import { UserProfile } from "@/types/collabconnect";

export async function generateProposalDraft(
  user: UserProfile,
  campaignId: string,
  creatorNotes = ""
): Promise<
  | {
      ok: true;
      draft: ProposalGenerationOutput;
      provider: string;
      usedFallback: boolean;
      notice: string;
    }
  | { ok: false; error: string; statusCode: number }
> {
  if (user.role !== "creator") {
    return {
      ok: false,
      error: "Only creators can generate campaign proposals.",
      statusCode: 403,
    };
  }

  const store = getStore();
  const campaign = store.campaigns.find(
    (c) => c.id === campaignId && c.status === "published"
  );
  if (!campaign) {
    return { ok: false, error: "Campaign not found or not published", statusCode: 404 };
  }

  const creator = store.creators.find((c) => c.userId === user.id);
  if (!creator) {
    return { ok: false, error: "Creator profile not found", statusCode: 404 };
  }

  const guardrail = checkAIGuardrails(user, "proposal");
  if (!guardrail.allowed) {
    return {
      ok: false,
      error: guardrail.reason ?? "Proposal assistant unavailable",
      statusCode: guardrail.statusCode ?? 503,
    };
  }

  const startedAt = Date.now();

  const missingRequirements: string[] = [];
  const hasPlatform = campaign.requiredPlatforms.some((rp) =>
    creator.platforms.some((cp) => cp.platform.toLowerCase() === rp.toLowerCase())
  );
  if (!hasPlatform) {
    missingRequirements.push(
      `Campaign requires ${campaign.requiredPlatforms.join(" / ")}, which is not listed on your profile.`
    );
  }
  if (
    campaign.preferredLanguages.length > 0 &&
    !campaign.preferredLanguages.some((l) =>
      creator.languages.some((cl) => cl.toLowerCase() === l.toLowerCase())
    )
  ) {
    missingRequirements.push(
      `Preferred languages (${campaign.preferredLanguages.join(", ")}) do not overlap with your listed languages.`
    );
  }
  if (creator.startingPrice !== null && creator.startingPrice > campaign.budgetMax) {
    missingRequirements.push(
      `Your starting price (₹${creator.startingPrice.toLocaleString("en-IN")}) is above the campaign max budget (₹${campaign.budgetMax.toLocaleString("en-IN")}).`
    );
  }

  const relevantExperience = creator.portfolioItems
    .slice(0, 3)
    .map(
      (item) =>
        `${item.title} (${item.platform}${item.verifiedCollab ? ", verified collaboration" : ""}): ${item.description}`
    );

  const deterministicFallback = (): ProposalGenerationOutput => {
    const recPrice =
      creator.startingPrice !== null
        ? Math.min(campaign.budgetMax, Math.max(campaign.budgetMin, creator.startingPrice))
        : campaign.budgetMin;

    return {
      pitch: [
        `Hi ${campaign.brandName} team,`,
        `I am ${creator.fullName}, a ${creator.niche} creator based in ${creator.location} speaking ${creator.languages.join(", ")}.`,
        relevantExperience.length > 0
          ? `Relevant work from my portfolio includes "${creator.portfolioItems[0].title}" on ${creator.portfolioItems[0].platform}.`
          : `I create ${creator.contentFormats.join(", ") || "authentic video"} content aligned with your ${campaign.category} brief.`,
        `For "${campaign.title}", I can deliver ${campaign.deliverables.join(" + ")} following your requirements (${campaign.contentRequirements || "authentic testing & disclosure"}).`,
        creatorNotes ? `Additional note: ${creatorNotes}` : "",
      ]
        .filter(Boolean)
        .join("\n\n"),
      relevantExperience:
        relevantExperience.length > 0
          ? relevantExperience
          : ["No matching portfolio items yet — consider adding a relevant sample before applying."],
      suggestedQuestions: [
        "When will product units or tracking UTM links be shared?",
        "Are there specific brand messaging points that must appear in the first 10 seconds?",
        "What is the preferred draft review turnaround window?",
      ],
      missingRequirements,
      recommendedPrice: recPrice,
    };
  };

  const result = await executeStructuredAI<ProposalGenerationOutput>({
    systemPrompt:
      "You help a creator draft an honest, personalized campaign proposal using ONLY their real profile and portfolio items. Highlight missing requirements clearly. Never fabricate qualifications, stats, or guarantee campaign ROI.",
    userPrompt: [
      wrapUntrustedData("campaign", JSON.stringify(campaign)),
      wrapUntrustedData("creator", JSON.stringify(creator)),
      creatorNotes ? wrapUntrustedData("creator_notes", creatorNotes) : "",
    ]
      .filter(Boolean)
      .join("\n"),
    schema: ProposalGenerationOutputSchema,
    deterministicFallback,
  });

  recordAIUsage({
    userId: user.id,
    feature: "proposal",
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
    draft: {
      ...result.data,
      missingRequirements,
    },
    provider: result.provider,
    usedFallback: result.usedFallback,
    notice:
      "AI-Assisted Proposal Draft — Edit and review carefully before submitting to the brand.",
  };
}
