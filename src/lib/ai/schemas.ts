import { z } from "zod";

export const DiscoveryFilterSchema = z.object({
  limit: z.number().int().min(1).max(20).default(5),
  niche: z.string().optional(),
  categories: z.array(z.string()).default([]),
  location: z.string().optional(),
  audienceLocation: z.string().optional(),
  languages: z.array(z.string()).default([]),
  platform: z.string().optional(),
  minFollowers: z.number().nonnegative().optional(),
  maxBudget: z.number().nonnegative().optional(),
  availability: z.enum(["available", "limited", "any"]).default("any"),
  requirePortfolioReview: z.boolean().default(false),
  contentFormat: z.string().optional(),
  objective: z.string().optional(),
  keywords: z.array(z.string()).default([]),
});

export type DiscoveryFilter = z.infer<typeof DiscoveryFilterSchema>;

export const ProfileGenerationOutputSchema = z.object({
  headline: z.string(),
  bio: z.string(),
  intro: z.string(),
  nicheDescription: z.string(),
  servicesOffered: z.array(
    z.object({
      name: z.string(),
      description: z.string(),
      suggestedDeliverable: z.string(),
    })
  ),
  portfolioDescriptions: z.array(
    z.object({
      title: z.string(),
      description: z.string(),
    })
  ),
  collabPitch: z.string(),
  brandIntroMessage: z.string(),
  sampleProposal: z.string(),
  skills: z.array(z.string()),
  categories: z.array(z.string()),
  improvementChecklist: z.array(
    z.object({
      id: z.string(),
      label: z.string(),
      priority: z.enum(["high", "medium", "low"]),
      completed: z.boolean(),
    })
  ),
});

export type ProfileGenerationOutput = z.infer<typeof ProfileGenerationOutputSchema>;

export const CampaignGenerationOutputSchema = z.object({
  title: z.string(),
  description: z.string(),
  brief: z.string(),
  category: z.string(),
  requiredPlatforms: z.array(z.string()),
  deliverables: z.array(z.string()),
  contentRequirements: z.string(),
  budgetGuidance: z.object({
    min: z.number().nonnegative(),
    max: z.number().nonnegative(),
    rationale: z.string(),
  }),
  timeline: z.string(),
  selectionCriteria: z.string(),
  targetLocation: z.string(),
  preferredLanguages: z.array(z.string()),
  objective: z.string(),
});

export type CampaignGenerationOutput = z.infer<typeof CampaignGenerationOutputSchema>;

export const ProposalGenerationOutputSchema = z.object({
  pitch: z.string(),
  relevantExperience: z.array(z.string()),
  suggestedQuestions: z.array(z.string()),
  missingRequirements: z.array(z.string()),
  recommendedPrice: z.number().nonnegative().nullable(),
});

export type ProposalGenerationOutput = z.infer<typeof ProposalGenerationOutputSchema>;

export const CollaborationAssistantOutputSchema = z.object({
  summary: z.string(),
  requirementHighlights: z.array(z.string()),
  draftMessage: z.string(),
  suggestedChecklist: z.array(z.string()),
  revisionActionItems: z.array(z.string()),
  pendingTasks: z.array(z.string()),
  blockedActionsNotice: z.string(),
});

export type CollaborationAssistantOutput = z.infer<
  typeof CollaborationAssistantOutputSchema
>;
