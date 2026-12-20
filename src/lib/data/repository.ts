import { createSupabaseServerClient, isSupabaseServerConfigured } from "@/lib/supabase/server";
import { getStore } from "@/lib/data/store";
import type {
  ApplicationRecord,
  CampaignRecord,
  MessageRecord,
  ReportRecord,
  ReviewRecord,
  ShortlistRecord,
} from "@/types/collabconnect";

/**
 * Dual-mode persistence layer:
 * Writes to Supabase Postgres when configured, and maintains local store consistency
 * for zero-config local demos and unit tests.
 */
export async function persistCampaign(campaign: CampaignRecord): Promise<void> {
  const store = getStore();
  store.campaigns.unshift(campaign);

  if (!isSupabaseServerConfigured()) return;
  const supabase = await createSupabaseServerClient();
  if (!supabase) return;

  await supabase.from("campaigns").insert({
    id: campaign.id,
    brand_id: campaign.brandId,
    title: campaign.title,
    description: campaign.description,
    brief: campaign.brief,
    category: campaign.category,
    required_platforms: campaign.requiredPlatforms,
    deliverables: campaign.deliverables,
    content_requirements: campaign.contentRequirements,
    budget_min: campaign.budgetMin,
    budget_max: campaign.budgetMax,
    currency: campaign.currency,
    timeline: campaign.timeline,
    selection_criteria: campaign.selectionCriteria,
    target_location: campaign.targetLocation,
    preferred_languages: campaign.preferredLanguages,
    objective: campaign.objective,
    status: campaign.status,
    ai_assisted: campaign.aiAssisted,
  });
}

export async function persistApplication(app: ApplicationRecord): Promise<void> {
  const store = getStore();
  store.applications.unshift(app);

  if (!isSupabaseServerConfigured()) return;
  const supabase = await createSupabaseServerClient();
  if (!supabase) return;

  await supabase.from("applications").insert({
    campaign_id: app.campaignId,
    creator_id: app.creatorId,
    pitch: app.pitch,
    proposed_price: app.proposedPrice,
    questions: app.questions,
    missing_requirements: app.missingRequirements,
    ai_assisted: app.aiAssisted,
    status: app.status,
  });
}

export async function persistShortlist(shortlist: ShortlistRecord): Promise<void> {
  const store = getStore();
  store.shortlists.unshift(shortlist);

  if (!isSupabaseServerConfigured()) return;
  const supabase = await createSupabaseServerClient();
  if (!supabase) return;

  await supabase.from("shortlists").upsert({
    brand_id: shortlist.brandId,
    creator_id: shortlist.creatorId,
    notes: shortlist.notes,
  });
}

export async function deleteShortlistRecord(
  brandId: string,
  creatorId: string
): Promise<void> {
  const store = getStore();
  store.shortlists = store.shortlists.filter(
    (s) => !(s.brandId === brandId && s.creatorId === creatorId)
  );

  if (!isSupabaseServerConfigured()) return;
  const supabase = await createSupabaseServerClient();
  if (!supabase) return;

  await supabase
    .from("shortlists")
    .delete()
    .eq("brand_id", brandId)
    .eq("creator_id", creatorId);
}

export async function persistMessage(msg: MessageRecord): Promise<void> {
  const store = getStore();
  store.messages.push(msg);

  if (!isSupabaseServerConfigured()) return;
  const supabase = await createSupabaseServerClient();
  if (!supabase) return;

  await supabase.from("messages").insert({
    collaboration_id: msg.collaborationId,
    sender_id: msg.senderId,
    body: msg.body,
    e2ee: Boolean(msg.e2ee),
    ciphertext: msg.ciphertext ?? null,
    iv: msg.iv ?? null,
    sender_key_fingerprint: msg.senderKeyFingerprint ?? null,
  });
}

export async function persistReview(review: ReviewRecord): Promise<void> {
  const store = getStore();
  store.reviews.unshift(review);

  if (!isSupabaseServerConfigured()) return;
  const supabase = await createSupabaseServerClient();
  if (!supabase) return;

  await supabase.from("reviews").insert({
    collaboration_id: review.collaborationId,
    reviewer_id: review.reviewerId,
    reviewee_id: review.revieweeId,
    rating: review.rating,
    comment: review.comment,
  });
}

export async function persistReport(report: ReportRecord): Promise<void> {
  const store = getStore();
  store.reports.unshift(report);

  if (!isSupabaseServerConfigured()) return;
  const supabase = await createSupabaseServerClient();
  if (!supabase) return;

  await supabase.from("reports").insert({
    reporter_id: report.reporterId,
    target_type: report.targetType,
    target_id: report.targetId,
    reason: report.reason,
    status: report.status,
  });
}
