import { createSupabaseServerClient, isSupabaseServerConfigured } from "@/lib/supabase/server";
import { getStore } from "@/lib/data/store";

/**
 * Hydrates non-sensitive public marketplace records from Supabase when configured,
 * and falls back cleanly to the local store when Supabase env vars are not set.
 */
export async function syncPublicMarketplaceFromSupabase(): Promise<{
  connected: boolean;
}> {
  if (!isSupabaseServerConfigured()) {
    return { connected: false };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { connected: false };

  try {
    const store = getStore();
    const { data: campaignRows } = await supabase
      .from("campaigns")
      .select("*")
      .eq("status", "published")
      .limit(50);

    if (Array.isArray(campaignRows) && campaignRows.length > 0) {
      for (const row of campaignRows) {
        if (!store.campaigns.some((c) => c.id === row.id)) {
          store.campaigns.push({
            id: row.id,
            brandId: row.brand_id,
            brandName: "Verified Brand",
            title: row.title,
            description: row.description,
            brief: row.brief ?? "",
            category: row.category,
            requiredPlatforms: row.required_platforms ?? [],
            deliverables: row.deliverables ?? [],
            contentRequirements: row.content_requirements ?? "",
            budgetMin: row.budget_min ?? 0,
            budgetMax: row.budget_max ?? 0,
            currency: row.currency ?? "INR",
            timeline: row.timeline ?? "",
            selectionCriteria: row.selection_criteria ?? "",
            targetLocation: row.target_location ?? "",
            preferredLanguages: row.preferred_languages ?? [],
            objective: row.objective ?? "",
            status: row.status,
            aiAssisted: Boolean(row.ai_assisted),
            createdAt: row.created_at,
          });
        }
      }
    }
    return { connected: true };
  } catch {
    return { connected: false };
  }
}

export function getIntegrationStatus() {
  const provider = (process.env.AI_PROVIDER ?? "deterministic").toLowerCase();
  const hasGeminiKey = Boolean(process.env.GEMINI_API_KEY);
  const hasOpenAIKey = Boolean(process.env.OPENAI_API_KEY);

  return {
    supabaseConfigured: isSupabaseServerConfigured(),
    activeAIProvider:
      provider === "gemini" && hasGeminiKey
        ? "gemini"
        : provider === "openai" && hasOpenAIKey
          ? "openai"
          : "deterministic",
    geminiKeyConfigured: hasGeminiKey,
    openaiKeyConfigured: hasOpenAIKey,
  };
}
