import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getStore, nextId } from "@/lib/data/store";
import {
  deleteShortlistRecord,
  persistShortlist,
} from "@/lib/data/repository";
import { requireUser, withApiErrorBoundary } from "@/lib/security/api-guard";
import { sanitizePlainText } from "@/lib/security/sanitize";

const ShortlistPostSchema = z.object({
  creatorId: z.string().min(1).max(64),
  notes: z.string().max(400).default(""),
});

export async function GET() {
  return withApiErrorBoundary(async () => {
    const auth = await requireUser(["brand", "admin"]);
    if (!auth.ok) return auth.response;

    const store = getStore();
    const items = store.shortlists.filter(
      (s) => s.brandId === auth.user.id || auth.user.role === "admin"
    );
    return NextResponse.json({ shortlists: items });
  });
}

export async function POST(req: NextRequest) {
  return withApiErrorBoundary(async () => {
    const auth = await requireUser(["brand", "admin"]);
    if (!auth.ok) return auth.response;

    const raw = await req.json().catch(() => null);
    const parsed = ShortlistPostSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid shortlist payload", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const store = getStore();
    const creator = store.creators.find(
      (c) => c.userId === parsed.data.creatorId
    );
    if (!creator) {
      return NextResponse.json({ error: "Creator not found" }, { status: 404 });
    }

    const existing = store.shortlists.find(
      (s) =>
        s.brandId === auth.user.id && s.creatorId === parsed.data.creatorId
    );
    if (existing) {
      return NextResponse.json({ shortlist: existing });
    }

    const shortlist = {
      id: nextId("short"),
      brandId: auth.user.id,
      creatorId: parsed.data.creatorId,
      notes: sanitizePlainText(parsed.data.notes, 400),
      createdAt: new Date().toISOString(),
    };
    await persistShortlist(shortlist);

    if (
      auth.user.aiPersonalizationOptIn &&
      store.aiSettings.featureFlags.responsibleLearning
    ) {
      store.aiSignals.push({
        id: nextId("sig"),
        actorId: auth.user.id,
        actorRole: auth.user.role,
        signalType: "shortlist",
        creatorId: parsed.data.creatorId,
        metadata: { source: "shortlist_action" },
        createdAt: new Date().toISOString(),
      });
    }

    return NextResponse.json({ shortlist }, { status: 201 });
  });
}

export async function DELETE(req: NextRequest) {
  return withApiErrorBoundary(async () => {
    const auth = await requireUser(["brand", "admin"]);
    if (!auth.ok) return auth.response;

    const { searchParams } = new URL(req.url);
    const creatorId = searchParams.get("creatorId") ?? "";
    if (!creatorId) {
      return NextResponse.json(
        { error: "creatorId query parameter is required" },
        { status: 400 }
      );
    }

    await deleteShortlistRecord(auth.user.id, creatorId);
    return NextResponse.json({ ok: true });
  });
}
