export type UserRole = "brand" | "creator" | "admin";
export type PlanTier = "free" | "premium";
export type AvailabilityStatus = "available" | "limited" | "booked";

export interface UserProfile {
  id: string;
  role: UserRole;
  fullName: string;
  email: string;
  phoneE164?: string;
  sessionVersion?: number;
  passwordHash?: string;
  avatarUrl?: string;
  location: string;
  languages: string[];
  planTier: PlanTier;
  aiPersonalizationOptIn: boolean;
  createdAt: string;
}

export interface CreatorPlatformStat {
  platform: "Instagram" | "YouTube" | "LinkedIn" | "X" | "Moj" | string;
  handle: string;
  followers: number;
  verified: boolean;
}

export interface CreatorService {
  name: string;
  description: string;
  price: number;
  deliverable: string;
}

export interface PortfolioItem {
  id: string;
  title: string;
  category: string;
  platform: string;
  description: string;
  brandName?: string;
  verifiedCollab: boolean;
  metricsNote?: string;
  aiGeneratedDescription?: boolean;
}

export interface CreatorRecord {
  userId: string;
  fullName: string;
  location: string;
  languages: string[];
  headline: string;
  bio: string;
  intro: string;
  niche: string;
  categories: string[];
  platforms: CreatorPlatformStat[];
  primaryPlatform: string;
  followerCount: number;
  engagementRate: number | null;
  engagementVerified: boolean;
  audienceLocation: string;
  audienceDemographics: {
    ageRange?: string;
    primaryInterest?: string;
    verified: boolean;
  } | null;
  startingPrice: number | null;
  currency: "INR" | "USD";
  availabilityStatus: AvailabilityStatus;
  services: CreatorService[];
  portfolioItems: PortfolioItem[];
  socialLinks: Record<string, string>;
  contentFormats: string[];
  collabPitch: string;
  brandIntroMessage: string;
  pastCollaborationsCount: number;
  portfolioQualityScore: number;
  bioAiGenerated?: boolean;
}

export interface BrandRecord {
  userId: string;
  fullName: string;
  companyName: string;
  industry: string;
  location: string;
  website?: string;
  verified: boolean;
}

export interface CampaignRecord {
  id: string;
  brandId: string;
  brandName: string;
  title: string;
  description: string;
  brief: string;
  category: string;
  requiredPlatforms: string[];
  deliverables: string[];
  contentRequirements: string;
  budgetMin: number;
  budgetMax: number;
  currency: "INR" | "USD";
  timeline: string;
  selectionCriteria: string;
  targetLocation: string;
  preferredLanguages: string[];
  objective: string;
  status: "draft" | "published" | "closed";
  aiAssisted: boolean;
  createdAt: string;
}

export interface ApplicationRecord {
  id: string;
  campaignId: string;
  creatorId: string;
  creatorName: string;
  pitch: string;
  proposedPrice: number;
  questions: string[];
  missingRequirements: string[];
  aiAssisted: boolean;
  status: "pending" | "shortlisted" | "accepted" | "rejected" | "completed";
  createdAt: string;
}

export interface ShortlistRecord {
  id: string;
  brandId: string;
  creatorId: string;
  campaignId?: string;
  notes: string;
  createdAt: string;
}

export interface DeliverableChecklistItem {
  id: string;
  label: string;
  done: boolean;
}

export interface CollaborationRecord {
  id: string;
  campaignId: string;
  applicationId?: string;
  campaignTitle: string;
  brandId: string;
  brandName: string;
  creatorId: string;
  creatorName: string;
  deliverablesChecklist: DeliverableChecklistItem[];
  revisionNotes: string;
  status: "active" | "in_review" | "completed" | "cancelled";
  createdAt: string;
}

export interface MessageRecord {
  id: string;
  collaborationId: string;
  senderId: string;
  senderName: string;
  senderRole: UserRole;
  body: string;
  e2ee?: boolean;
  ciphertext?: string;
  iv?: string;
  senderKeyFingerprint?: string;
  createdAt: string;
}

export interface UserE2EEKeyRecord {
  userId: string;
  publicKeyJwk: JsonWebKey;
  keyFingerprint: string;
  updatedAt: string;
}

export interface NotificationRecord {
  id: string;
  userId: string;
  type: string;
  title: string;
  body: string;
  href: string;
  readAt: string | null;
  createdAt: string;
}

export interface MatchingWeights {
  niche: number;
  location: number;
  language: number;
  platform: number;
  budget: number;
  engagement: number;
  portfolio: number;
  availability: number;
}

export interface AISettings {
  aiEnabled: boolean;
  featureFlags: {
    discovery: boolean;
    profileBuilder: boolean;
    campaignAssistant: boolean;
    proposalAssistant: boolean;
    collaborationAssistant: boolean;
    responsibleLearning: boolean;
  };
  matchingWeights: MatchingWeights;
  freeDailyLimit: number;
  premiumDailyLimit: number;
  premiumOnlyFeatures: string[];
  updatedAt: string;
}

export interface AIUsageLog {
  id: string;
  userId: string;
  feature: "discovery" | "profile" | "campaign" | "proposal" | "collab";
  provider: string;
  model: string;
  promptTokens: number;
  completionTokens: number;
  estimatedCostUsd: number;
  latencyMs: number;
  status: "success" | "fallback" | "rate_limited" | "error";
  createdAt: string;
}

export interface AIAuditLog {
  id: string;
  actorId: string;
  action: string;
  targetType: string;
  targetId: string;
  metadata: Record<string, unknown>;
  createdAt: string;
}

export type SignalType =
  | "search"
  | "profile_visit"
  | "shortlist"
  | "contact"
  | "application"
  | "accepted"
  | "completed";

export interface AIRecommendationSignal {
  id: string;
  actorId: string;
  actorRole: UserRole;
  signalType: SignalType;
  creatorId?: string;
  campaignId?: string;
  metadata: Record<string, unknown>;
  createdAt: string;
}

export interface AIRecommendationFeedback {
  id: string;
  userId: string;
  contextType:
    | "creator_match"
    | "campaign_match"
    | "profile_suggestion"
    | "proposal"
    | "collaboration";
  targetId: string;
  rating: "helpful" | "inaccurate";
  reason: string;
  status: "open" | "reviewed";
  createdAt: string;
}

export interface ReviewRecord {
  id: string;
  collaborationId: string;
  reviewerId: string;
  reviewerName: string;
  revieweeId: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface ReportRecord {
  id: string;
  reporterId: string;
  targetType: "creator" | "brand" | "campaign" | "message";
  targetId: string;
  reason: string;
  status: "open" | "reviewed" | "resolved";
  createdAt: string;
}

export type PlanCode = "free" | "creator_pro" | "brand_growth";
export type BillingCycle = "monthly" | "yearly";

export interface SubscriptionRecord {
  id: string;
  userId: string;
  planCode: PlanCode;
  billingCycle: BillingCycle;
  amountInr: number;
  provider: "razorpay" | "sandbox";
  providerOrderId: string;
  providerPaymentId: string;
  status: "pending" | "active" | "cancelled" | "expired";
  currentPeriodEnd: string | null;
  createdAt: string;
}

export interface EscrowPaymentRecord {
  id: string;
  collaborationId: string;
  brandId: string;
  creatorId: string;
  grossAmountInr: number;
  platformFeePercent: number;
  platformFeeInr: number;
  creatorPayoutInr: number;
  provider: "razorpay" | "sandbox";
  providerOrderId: string;
  providerPaymentId: string;
  status: "created" | "escrow_funded" | "released" | "refunded" | "failed";
  approvedByBrandAt: string | null;
  createdAt: string;
}

export interface CreatorPayoutAccount {
  userId: string;
  accountHolderName: string;
  upiId: string;
  bankLast4: string;
  ifscCode: string;
  kycStatus: "pending" | "verified" | "rejected";
  updatedAt: string;
}
