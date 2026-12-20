import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getStore, nextId } from "@/lib/data/store";
import { persistApplication } from "@/lib/data/repository";
import { requireUser, withApiErrorBoundary } from "@/lib/security/api-guard";
import { sanitizePlainText } from "@/lib/security/sanitize";

const CreateApplicationSchema = z.object({
  campaignId: z.string().min(1).max(64),
  pitch: z.string().min(10).max(2500),
  proposedPrice: z.number().nonnegative(),
  questions: z.array(z.string().max(300)).default([]),
  missingRequirements: z.array(z.string().max(300)).default([]),
  aiAssisted: z.boolean().default(false),
  creatorApproved: z.boolean().default(true),
});

const UpdateApplicationSchema = z.object({
  applicationId: z.string().min(1).max(64),
  status: z.enum(["pending", "shortlisted", "accepted", "rejected", "completed"]),
});

export async function GET() {
  return withApiErrorBoundary(async () => {
    const auth = await requireUser();
    if (!auth.ok) return auth.response;

    const store = getStore();
    const apps = store.applications.filter((app) => {
      if (auth.user.role === "admin") return true;
      if (auth.user.role === "creator") return app.creatorId === auth.user.id;
      const camp = store.campaigns.find((c) => c.id === app.campaignId);
      return camp?.brandId === auth.user.id;
    });
    return NextResponse.json({ applications: apps });
  });
}

export async function POST(req: NextRequest) {
  return withApiErrorBoundary(async () => {
    const auth = await requireUser(["creator"]);
    if (!auth.ok) return auth.response;

    const raw = await req.json().catch(() => null);
    const parsed = CreateApplicationSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid application payload" },
        { status: 400 }
      );
    }
    if (parsed.data.aiAssisted && !parsed.data.creatorApproved) {
      return NextResponse.json(
        {
          error:
            "Creator approval is required before submitting an AI-assisted proposal.",
        },
        { status: 400 }
      );
    }

    const store = getStore();
    const campaign = store.campaigns.find((c) => c.id === parsed.data.campaignId);
    if (!campaign || campaign.status !== "published") {
      return NextResponse.json(
        { error: "Campaign not available" },
        { status: 404 }
      );
    }

    const application = {
      id: nextId("app"),
      campaignId: campaign.id,
      creatorId: auth.user.id,
      creatorName: auth.user.fullName,
      pitch: sanitizePlainText(parsed.data.pitch, 2500),
      proposedPrice: parsed.data.proposedPrice,
      questions: parsed.data.questions.map((q) => sanitizePlainText(q, 300)),
      missingRequirements: parsed.data.missingRequirements,
      aiAssisted: parsed.data.aiAssisted,
      status: "pending" as const,
      createdAt: new Date().toISOString(),
    };
    await persistApplication(application);

    if (
      auth.user.aiPersonalizationOptIn &&
      store.aiSettings.featureFlags.responsibleLearning
    ) {
      store.aiSignals.push({
        id: nextId("sig"),
        actorId: auth.user.id,
        actorRole: auth.user.role,
        signalType: "application",
        creatorId: auth.user.id,
        campaignId: campaign.id,
        metadata: { aiAssisted: parsed.data.aiAssisted },
        createdAt: new Date().toISOString(),
      });
    }

    store.notifications.unshift({
      id: nextId("notif"),
      userId: campaign.brandId,
      type: "application",
      title: "New Campaign Proposal",
      body: `${auth.user.fullName} applied to ${campaign.title}.`,
      href: "/applications",
      readAt: null,
      createdAt: new Date().toISOString(),
    });

    return NextResponse.json({ application }, { status: 201 });
  });
}

export async function PATCH(req: NextRequest) {
  return withApiErrorBoundary(async () => {
    const auth = await requireUser(["brand", "admin"]);
    if (!auth.ok) return auth.response;

    const raw = await req.json().catch(() => null);
    const parsed = UpdateApplicationSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid status update" },
        { status: 400 }
      );
    }
    const store = getStore();
    const app = store.applications.find(
      (a) => a.id === parsed.data.applicationId
    );
    if (!app) {
      return NextResponse.json(
        { error: "Application not found" },
        { status: 404 }
      );
    }
    const campaign = store.campaigns.find((c) => c.id === app.campaignId);
    if (
      !campaign ||
      (campaign.brandId !== auth.user.id && auth.user.role !== "admin")
    ) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    app.status = parsed.data.status;

    if (parsed.data.status === "accepted" || parsed.data.status === "completed") {
      store.aiSignals.push({
        id: nextId("sig"),
        actorId: auth.user.id,
        actorRole: auth.user.role,
        signalType: parsed.data.status === "accepted" ? "accepted" : "completed",
        creatorId: app.creatorId,
        campaignId: campaign.id,
        metadata: { applicationId: app.id },
        createdAt: new Date().toISOString(),
      });

      if (
        parsed.data.status === "accepted" &&
        !store.collaborations.some(
          (c) => c.campaignId === campaign.id && c.creatorId === app.creatorId
        )
      ) {
        store.collaborations.unshift({
          id: nextId("collab"),
          campaignId: campaign.id,
          applicationId: app.id,
          campaignTitle: campaign.title,
          brandId: campaign.brandId,
          brandName: campaign.brandName,
          creatorId: app.creatorId,
          creatorName: app.creatorName,
          deliverablesChecklist: campaign.deliverables.map((d, i) => ({
            id: `del-${i + 1}`,
            label: d,
            done: false,
          })),
          revisionNotes: "",
          status: "active",
          createdAt: new Date().toISOString(),
        });
      }
    }

    return NextResponse.json({ application: app });
  });
}
