import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getStore } from "@/lib/data/store";
import { requireUser, withApiErrorBoundary } from "@/lib/security/api-guard";
import { isSafeHttpUrl, sanitizePlainText } from "@/lib/security/sanitize";

const ProfileUpdateSchema = z.object({
  headline: z.string().max(160).optional(),
  bio: z.string().max(1200).optional(),
  intro: z.string().max(500).optional(),
  niche: z.string().max(180).optional(),
  categories: z.array(z.string().max(50)).optional(),
  startingPrice: z.number().nonnegative().nullable().optional(),
  collabPitch: z.string().max(800).optional(),
  brandIntroMessage: z.string().max(800).optional(),
  socialLinks: z.record(z.string(), z.string()).optional(),
  companyName: z.string().max(120).optional(),
  industry: z.string().max(120).optional(),
  website: z.string().max(250).optional(),
  bioAiGenerated: z.boolean().optional(),
  creatorApproved: z.boolean().default(false),
  aiPersonalizationOptIn: z.boolean().optional(),
});

export async function GET() {
  return withApiErrorBoundary(async () => {
    const auth = await requireUser();
    if (!auth.ok) return auth.response;

    const store = getStore();
    const creator =
      store.creators.find((c) => c.userId === auth.user.id) ?? null;
    const brand = store.brands.find((b) => b.userId === auth.user.id) ?? null;
    return NextResponse.json({ user: auth.user, creator, brand });
  });
}

export async function PATCH(req: NextRequest) {
  return withApiErrorBoundary(async () => {
    const auth = await requireUser();
    if (!auth.ok) return auth.response;

    const raw = await req.json().catch(() => null);
    const parsed = ProfileUpdateSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid profile update" },
        { status: 400 }
      );
    }

    const store = getStore();
    const targetUser = store.users.find((u) => u.id === auth.user.id);
    if (
      targetUser &&
      typeof parsed.data.aiPersonalizationOptIn === "boolean"
    ) {
      targetUser.aiPersonalizationOptIn = parsed.data.aiPersonalizationOptIn;
    }

    const creator = store.creators.find((c) => c.userId === auth.user.id);
    if (creator) {
      if (parsed.data.bioAiGenerated && !parsed.data.creatorApproved) {
        return NextResponse.json(
          {
            error:
              "Creator approval is required before saving AI-generated profile changes.",
          },
          { status: 400 }
        );
      }
      if (typeof parsed.data.headline === "string") {
        creator.headline = sanitizePlainText(parsed.data.headline, 160);
      }
      if (typeof parsed.data.bio === "string") {
        creator.bio = sanitizePlainText(parsed.data.bio, 1200);
      }
      if (typeof parsed.data.intro === "string") {
        creator.intro = sanitizePlainText(parsed.data.intro, 500);
      }
      if (typeof parsed.data.niche === "string") {
        creator.niche = sanitizePlainText(parsed.data.niche, 180);
      }
      if (Array.isArray(parsed.data.categories)) {
        creator.categories = parsed.data.categories
          .map((c) => sanitizePlainText(c, 50))
          .filter(Boolean);
      }
      if (parsed.data.startingPrice !== undefined) {
        creator.startingPrice = parsed.data.startingPrice;
      }
      if (typeof parsed.data.collabPitch === "string") {
        creator.collabPitch = sanitizePlainText(parsed.data.collabPitch, 800);
      }
      if (typeof parsed.data.brandIntroMessage === "string") {
        creator.brandIntroMessage = sanitizePlainText(
          parsed.data.brandIntroMessage,
          800
        );
      }
      if (parsed.data.socialLinks) {
        const cleanLinks: Record<string, string> = {};
        for (const [k, url] of Object.entries(parsed.data.socialLinks)) {
          if (isSafeHttpUrl(url)) {
            cleanLinks[sanitizePlainText(k, 30)] = url;
          }
        }
        creator.socialLinks = { ...creator.socialLinks, ...cleanLinks };
      }
      if (typeof parsed.data.bioAiGenerated === "boolean") {
        creator.bioAiGenerated = parsed.data.bioAiGenerated;
      }
    }

    const brand = store.brands.find((b) => b.userId === auth.user.id);
    if (brand) {
      if (typeof parsed.data.companyName === "string") {
        brand.companyName = sanitizePlainText(parsed.data.companyName, 120);
      }
      if (typeof parsed.data.industry === "string") {
        brand.industry = sanitizePlainText(parsed.data.industry, 120);
      }
      if (typeof parsed.data.website === "string" && isSafeHttpUrl(parsed.data.website)) {
        brand.website = parsed.data.website;
      }
    }

    return NextResponse.json({
      user: targetUser ?? auth.user,
      creator,
      brand,
    });
  });
}
