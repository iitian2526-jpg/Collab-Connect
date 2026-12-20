import { executeStructuredAI } from "@/lib/ai/provider";
import {
  checkAIGuardrails,
  recordAIUsage,
  wrapUntrustedData,
} from "@/lib/ai/guardrails";
import {
  ProfileGenerationOutput,
  ProfileGenerationOutputSchema,
} from "@/lib/ai/schemas";
import { getStore } from "@/lib/data/store";
import { CreatorRecord, UserProfile } from "@/types/collabconnect";

export interface ProfileAssistantInput {
  contentFocus: string;
  skills: string;
  interests: string;
  experienceSummary: string;
  targetBrands?: string;
}

export function analyzeProfileGaps(
  creator: CreatorRecord | null
): ProfileGenerationOutput["improvementChecklist"] {
  if (!creator) {
    return [
      { id: "chk-bio", label: "Write a clear bio explaining who your audience is", priority: "high", completed: false },
      { id: "chk-niche", label: "Define your primary content niche and 2-3 categories", priority: "high", completed: false },
      { id: "chk-services", label: "Add at least one service package with deliverables", priority: "high", completed: false },
      { id: "chk-portfolio", label: "Add portfolio examples from past work", priority: "medium", completed: false },
      { id: "chk-price", label: "Add an optional starting price for brand discovery", priority: "medium", completed: false },
      { id: "chk-links", label: "Add valid social media profile links", priority: "high", completed: false },
    ];
  }

  return [
    {
      id: "chk-bio",
      label: "Profile bio clarity (at least 60 characters explaining niche & audience)",
      priority: "high",
      completed: creator.bio.trim().length >= 60,
    },
    {
      id: "chk-niche",
      label: "Explain content niche and assign at least 2 categories",
      priority: "high",
      completed: creator.niche.trim().length > 3 && creator.categories.length >= 2,
    },
    {
      id: "chk-services",
      label: "Add service packages and clear deliverables",
      priority: "high",
      completed: creator.services.length > 0,
    },
    {
      id: "chk-portfolio",
      label: "Include at least 2 relevant portfolio examples",
      priority: "medium",
      completed: creator.portfolioItems.length >= 2,
    },
    {
      id: "chk-price",
      label: "Add an optional starting price so brands can match budgets",
      priority: "medium",
      completed: creator.startingPrice !== null && creator.startingPrice > 0,
    },
    {
      id: "chk-links",
      label: "Add valid social media profile links (https://...)",
      priority: "high",
      completed: Object.values(creator.socialLinks).some((url) =>
        /^https?:\/\//i.test(url)
      ),
    },
  ];
}

export async function generateProfileDraft(
  user: UserProfile,
  input: ProfileAssistantInput
): Promise<
  | {
      ok: true;
      draft: ProfileGenerationOutput;
      provider: string;
      usedFallback: boolean;
      aiGeneratedNotice: string;
    }
  | { ok: false; error: string; statusCode: number }
> {
  const guardrail = checkAIGuardrails(user, "profile");
  if (!guardrail.allowed) {
    return {
      ok: false,
      error: guardrail.reason ?? "Profile assistant unavailable",
      statusCode: guardrail.statusCode ?? 503,
    };
  }

  const store = getStore();
  const existingCreator = store.creators.find((c) => c.userId === user.id) ?? null;
  const checklist = analyzeProfileGaps(existingCreator);
  const startedAt = Date.now();

  const buildDeterministicDraft = (): ProfileGenerationOutput => {
    const focus = input.contentFocus.trim() || existingCreator?.niche || "Digital Content Creation";
    const skillsList = input.skills
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const finalSkills =
      skillsList.length > 0 ? skillsList : ["Short-form Video", "Product Storytelling", "Audience Q&A"];

    const city = user.location || "India";
    const langs = user.languages.length > 0 ? user.languages.join(" & ") : "English";

    return {
      headline: `${focus} Creator in ${city} | ${finalSkills[0]}`,
      bio: `Creating practical ${focus.toLowerCase()} content in ${langs} for audiences in ${city}. Focused on ${input.interests || "authentic product tests and honest audience guidance"}. ${input.experienceSummary ? `Background: ${input.experienceSummary}.` : ""}`.trim(),
      intro: `Hi, I am ${user.fullName}, a ${focus.toLowerCase()} creator based in ${city} producing ${finalSkills.slice(0, 2).join(" and ")} content.`,
      nicheDescription: `Specializing in ${focus} with hands-on demonstrations tailored for ${langs}-speaking viewers.`,
      servicesOffered: [
        {
          name: "Sponsored Short-Form Reel",
          description: `End-to-end scripting, filming, and editing centered on ${focus}.`,
          suggestedDeliverable: "1 Reel (45-60s) + 2 Story frames",
        },
        {
          name: "Product Unboxing & Demo",
          description: "Honest walkthrough highlighting real-world usage and key features.",
          suggestedDeliverable: "1 Dedicated Video or Carousel",
        },
      ],
      portfolioDescriptions: (existingCreator?.portfolioItems ?? []).map((item) => ({
        title: item.title,
        description: `${item.description} (Drafted summary — please review before saving.)`,
      })),
      collabPitch: `I partner with ${input.targetBrands || "brands in my niche"} to create clear, relatable product breakdowns without exaggerated claims.`,
      brandIntroMessage: `Hello! I am ${user.fullName} (${city}). Based on my focus in ${focus}, I would love to collaborate on your upcoming campaign. Happy to share my media kit and availability.`,
      sampleProposal: `Proposal Outline: 1) Hook tailored to ${langs} viewers, 2) Hands-on demonstration of key product benefits, 3) Transparent disclosure and tracked link placement.`,
      skills: finalSkills,
      categories: Array.from(
        new Set([
          ...focus.split(/[,&/]+/).map((s) => s.trim()).filter(Boolean),
          ...(existingCreator?.categories ?? []),
        ])
      ).slice(0, 5),
      improvementChecklist: checklist,
    };
  };

  const result = await executeStructuredAI<ProfileGenerationOutput>({
    systemPrompt:
      "You are an ethical Creator Profile Assistant. Generate editable profile copy strictly from the creator's provided answers and real profile data. NEVER invent followers, verified metrics, brand collaborations, or qualifications. Clearly avoid unverified claims.",
    userPrompt: [
      wrapUntrustedData("creator_answers", JSON.stringify(input)),
      wrapUntrustedData("real_profile", JSON.stringify({
        fullName: user.fullName,
        location: user.location,
        languages: user.languages,
        pastCollaborationsCount: existingCreator?.pastCollaborationsCount ?? 0,
      })),
    ].join("\n"),
    schema: ProfileGenerationOutputSchema,
    deterministicFallback: buildDeterministicDraft,
  });

  recordAIUsage({
    userId: user.id,
    feature: "profile",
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
      improvementChecklist: checklist,
    },
    provider: result.provider,
    usedFallback: result.usedFallback,
    aiGeneratedNotice:
      "AI-Generated Draft — Review, edit, and explicitly approve before publishing to your profile.",
  };
}
