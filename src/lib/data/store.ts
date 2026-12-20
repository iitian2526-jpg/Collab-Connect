import {
  AIAuditLog,
  AIRecommendationFeedback,
  AIRecommendationSignal,
  AISettings,
  AIUsageLog,
  ApplicationRecord,
  BrandRecord,
  CampaignRecord,
  CollaborationRecord,
  CreatorPayoutAccount,
  CreatorRecord,
  EscrowPaymentRecord,
  MessageRecord,
  NotificationRecord,
  ReportRecord,
  ReviewRecord,
  ShortlistRecord,
  SubscriptionRecord,
  UserE2EEKeyRecord,
  UserProfile,
} from "@/types/collabconnect";
import {
  SEED_AI_SETTINGS,
  SEED_APPLICATIONS,
  SEED_AUDIT_LOGS,
  SEED_BRANDS,
  SEED_CAMPAIGNS,
  SEED_COLLABORATIONS,
  SEED_CREATORS,
  SEED_FEEDBACK,
  SEED_MESSAGES,
  SEED_NOTIFICATIONS,
  SEED_SHORTLISTS,
  SEED_SIGNALS,
  SEED_USAGE_LOGS,
  SEED_USERS,
} from "./seed";

export interface PasswordResetRecord {
  id: string;
  userId: string | null;
  channel: "email" | "sms";
  identifierHash: string;
  otpHash: string;
  attempts: number;
  maxAttempts: number;
  lockedUntil: number | null;
  expiresAt: number;
  usedAt: number | null;
  createdAt: number;
}

export interface CollabStore {
  users: UserProfile[];
  brands: BrandRecord[];
  creators: CreatorRecord[];
  campaigns: CampaignRecord[];
  applications: ApplicationRecord[];
  shortlists: ShortlistRecord[];
  collaborations: CollaborationRecord[];
  messages: MessageRecord[];
  notifications: NotificationRecord[];
  aiSettings: AISettings;
  aiUsageLogs: AIUsageLog[];
  aiAuditLogs: AIAuditLog[];
  aiSignals: AIRecommendationSignal[];
  aiFeedback: AIRecommendationFeedback[];
  reviews: ReviewRecord[];
  reports: ReportRecord[];
  subscriptions: SubscriptionRecord[];
  escrowPayments: EscrowPaymentRecord[];
  payoutAccounts: CreatorPayoutAccount[];
  e2eePublicKeys: UserE2EEKeyRecord[];
  passwordResetTokens: PasswordResetRecord[];
  resetCooldowns: Map<string, number>;
  aiCache: Map<string, { value: unknown; expiresAt: number }>;
  rateLimitMap: Map<string, { count: number; resetAt: number }>;
}

const globalForStore = globalThis as unknown as {
  __collabConnectStore?: CollabStore;
};

function clone<T>(val: T): T {
  return JSON.parse(JSON.stringify(val)) as T;
}

export function createInitialStore(): CollabStore {
  return {
    users: clone(SEED_USERS),
    brands: clone(SEED_BRANDS),
    creators: clone(SEED_CREATORS),
    campaigns: clone(SEED_CAMPAIGNS),
    applications: clone(SEED_APPLICATIONS),
    shortlists: clone(SEED_SHORTLISTS),
    collaborations: clone(SEED_COLLABORATIONS),
    messages: clone(SEED_MESSAGES),
    notifications: clone(SEED_NOTIFICATIONS),
    aiSettings: clone(SEED_AI_SETTINGS),
    aiUsageLogs: clone(SEED_USAGE_LOGS),
    aiAuditLogs: clone(SEED_AUDIT_LOGS),
    aiSignals: clone(SEED_SIGNALS),
    aiFeedback: clone(SEED_FEEDBACK),
    reviews: [],
    reports: [],
    subscriptions: [],
    escrowPayments: [],
    payoutAccounts: [
      {
        userId: "creator-1",
        accountHolderName: "Rohan Kulkarni",
        upiId: "rohan.tech@upi",
        bankLast4: "4821",
        ifscCode: "HDFC0000123",
        kycStatus: "verified",
        updatedAt: "2026-12-01T10:00:00.000Z",
      },
    ],
    e2eePublicKeys: [],
    passwordResetTokens: [],
    resetCooldowns: new Map(),
    aiCache: new Map(),
    rateLimitMap: new Map(),
  };
}

export function getStore(): CollabStore {
  if (!globalForStore.__collabConnectStore) {
    globalForStore.__collabConnectStore = createInitialStore();
  }
  return globalForStore.__collabConnectStore;
}

export function resetStore(): CollabStore {
  globalForStore.__collabConnectStore = createInitialStore();
  return globalForStore.__collabConnectStore;
}

export function nextId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}
