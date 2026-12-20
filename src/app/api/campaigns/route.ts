import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/session";
import { getStore, nextId } from "@/lib/data/store";
import { persistCampaign } from "@/lib/data/repository";
import { syncPublicMarketplaceFromSupabase } from "@/lib/data/supabase-sync";
import { requireUser, withApiErrorBoundary } from "@/lib/security/api-guard";
import { sanitizePlainText } from "@/lib/security/sanitize";

const CreateCampaignSchema = z.object({
  title: z.string().min(3).max(180),
  description: z.string().min(10).max(1500),
  brief: z.string().max(2000).default(""),
  category: z.string().min(2).max(80),
  requiredPlatforms: z.array(z.string().max(40)).min(1),
  deliverables: z.array(z.string().max(200)).min(1),
  contentRequirements: z.string().max(1000).default(""),
  budgetMin: z.number().nonnegative(),
  budgetMax: z.number().nonnegative(),
  timeline: z.string().max(150).default("2 weeks"),
  selectionCriteria: z.string().max(500).default(""),
  targetLocation: z.string().max(120).default(""),
  preferredLanguages: z.array(z.string().max(40)).default([]),
  objective: z.string().max(300).default(""),
  status: z.enum(["draft", "published"]).default("published"),
  aiAssisted: z.boolean().default(false),
  brandApproved: z.boolean().default(false),
});

export async function GET() {
  return withApiErrorBoundary(async () => {
    await syncPublicMarketplaceFromSupabase();
    const store = getStore();
    const user = await getCurrentUser();
    const campaigns = store.campaigns.filter(
      (c) =>
        c.status === "published" ||
        (user && (c.brandId === user.id || user.role === "admin"))
    );
    return NextResponse.json({ campaigns });
  });
}

export async function POST(req: NextRequest) {
  return withApiErrorBoundary(async () => {
    const auth = await requireUser(["brand", "admin"]);
    if (!auth.ok) return auth.response;

    const raw = await req.json().catch(() => null);
    const parsed = CreateCampaignSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid campaign data", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    if (
      parsed.data.aiAssisted &&
      parsed.data.status === "published" &&
      !parsed.data.brandApproved
    ) {
      return NextResponse.json(
        {
          error:
            "Brand approval is required before publishing an AI-assisted campaign.",
        },
        { status: 400 }
      );
    }

    const store = getStore();
    const brand = store.brands.find((b) => b.userId === auth.user.id);
    const campaign = {
      id: nextId("camp"),
      brandId: auth.user.id,
      brandName: brand?.companyName ?? auth.user.fullName,
      title: sanitizePlainText(parsed.data.title, 180),
      description: sanitizePlainText(parsed.data.description, 1500),
      brief: sanitizePlainText(parsed.data.brief, 2000),
      category: sanitizePlainText(parsed.data.category, 80),
      requiredPlatforms: parsed.data.requiredPlatforms,
      deliverables: parsed.data.deliverables,
      contentRequirements: sanitizePlainText(
        parsed.data.contentRequirements,
        1000
      ),
      budgetMin: parsed.data.budgetMin,
      budgetMax: parsed.data.budgetMax,
      currency: "INR" as const,
      timeline: sanitizePlainText(parsed.data.timeline, 150),
      selectionCriteria: sanitizePlainText(parsed.data.selectionCriteria, 500),
      targetLocation: sanitizePlainText(parsed.data.targetLocation, 120),
      preferredLanguages: parsed.data.preferredLanguages,
      objective: sanitizePlainText(parsed.data.objective, 300),
      status: parsed.data.status,
      aiAssisted: parsed.data.aiAssisted,
      createdAt: new Date().toISOString(),
    };

    await persistCampaign(campaign);
    return NextResponse.json({ campaign }, { status: 201 });
  });
}
