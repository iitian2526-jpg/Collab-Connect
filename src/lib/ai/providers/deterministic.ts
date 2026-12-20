import { DiscoveryFilter } from "@/lib/ai/schemas";

const KNOWN_LOCATIONS = [
  "maharashtra",
  "pune",
  "mumbai",
  "nagpur",
  "bengaluru",
  "delhi",
  "karnataka",
];

const KNOWN_LANGUAGES = ["hindi", "marathi", "english", "tamil", "telugu", "kannada"];

const KNOWN_PLATFORMS = ["instagram", "youtube", "linkedin", "x", "moj"];

const KNOWN_NICHES = [
  { key: "tech", terms: ["tech", "technology", "gadget", "gadgets", "smartphone", "laptop", "audio", "earbuds", "electronics"] },
  { key: "lifestyle", terms: ["lifestyle", "wellness", "travel", "decor"] },
  { key: "software", terms: ["software", "saas", "ai", "developer"] },
];

/**
 * Deterministic natural-language to structured filter parser.
 * Supports initial queries and conversational refinements (e.g., "Only show Pune", "under ₹5,000").
 */
export function parseNaturalLanguageToFilters(
  query: string,
  refinements: string[] = []
): DiscoveryFilter {
  const combined = `${query} ${refinements.join(" ")}`.toLowerCase();

  // Extract requested creator count
  const countMatch = query.match(/\b(\d{1,2})\s+(?:\w+\s+)?creators?\b/i);
  const limit = countMatch ? Math.min(20, Math.max(1, Number(countMatch[1]))) : 5;

  // Location: latest refinement overrides broader earlier location (e.g., Maharashtra -> Pune)
  let location: string | undefined;
  for (const text of [query, ...refinements]) {
    const lower = text.toLowerCase();
    for (const loc of KNOWN_LOCATIONS) {
      if (lower.includes(loc)) {
        location = loc.charAt(0).toUpperCase() + loc.slice(1);
      }
    }
  }

  // Platform: latest refinement overrides earlier platform
  let platform: string | undefined;
  for (const text of [query, ...refinements]) {
    const lower = text.toLowerCase();
    for (const plat of KNOWN_PLATFORMS) {
      if (lower.includes(plat)) {
        platform =
          plat === "youtube"
            ? "YouTube"
            : plat === "instagram"
              ? "Instagram"
              : plat === "linkedin"
                ? "LinkedIn"
                : plat.toUpperCase();
      }
    }
  }

  // Languages
  const languages: string[] = [];
  for (const lang of KNOWN_LANGUAGES) {
    if (combined.includes(lang)) {
      languages.push(lang.charAt(0).toUpperCase() + lang.slice(1));
    }
  }

  // Budget extraction (e.g., "under ₹5,000", "under 5000", "budget 6000")
  let maxBudget: number | undefined;
  for (const text of [query, ...refinements]) {
    const budgetMatch = text.match(/(?:under|below|max|within|budget(?:\s+of)?)\s*[₹$]?\s*([\d,]+)/i);
    if (budgetMatch) {
      const val = Number(budgetMatch[1].replace(/,/g, ""));
      if (!Number.isNaN(val) && val > 0) {
        maxBudget = val;
      }
    }
  }

  // Niche & Categories
  const categories: string[] = [];
  let niche: string | undefined;
  for (const group of KNOWN_NICHES) {
    if (group.terms.some((t) => combined.includes(t))) {
      if (group.key === "tech") {
        niche = "Technology";
        categories.push("Technology", "Gadgets");
      } else if (group.key === "lifestyle") {
        niche = niche ?? "Lifestyle";
        categories.push("Lifestyle");
      } else if (group.key === "software") {
        niche = niche ?? "Technology & Software";
        categories.push("Software");
      }
    }
  }

  const requirePortfolioReview =
    combined.includes("portfolio") || combined.includes("review");

  const keywords = combined
    .split(/[^a-z0-9]+/i)
    .filter((w) => w.length > 3 && !["show", "more", "find", "need", "creators", "with", "from", "have", "that", "within"].includes(w));

  return {
    limit,
    niche,
    categories: Array.from(new Set(categories)),
    location,
    audienceLocation: combined.includes("gadget") ? "Gadgets" : undefined,
    languages,
    platform,
    maxBudget,
    availability: "any",
    requirePortfolioReview,
    keywords: Array.from(new Set(keywords)).slice(0, 8),
  };
}
