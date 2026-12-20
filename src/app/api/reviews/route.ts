import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getStore, nextId } from "@/lib/data/store";
import { persistReview } from "@/lib/data/repository";
import { requireUser, withApiErrorBoundary } from "@/lib/security/api-guard";
import { sanitizePlainText } from "@/lib/security/sanitize";

const CreateReviewSchema = z.object({
  collaborationId: z.string().min(1).max(64),
  rating: z.number().int().min(1).max(5),
  comment: z.string().min(3).max(800),
});

export async function GET(req: NextRequest) {
  return withApiErrorBoundary(async () => {
    const { searchParams } = new URL(req.url);
    const revieweeId = searchParams.get("revieweeId") ?? "";
    const store = getStore();
    const reviews = revieweeId
      ? store.reviews.filter((r) => r.revieweeId === revieweeId)
      : store.reviews;
    return NextResponse.json({ reviews });
  });
}

export async function POST(req: NextRequest) {
  return withApiErrorBoundary(async () => {
    const auth = await requireUser();
    if (!auth.ok) return auth.response;

    const raw = await req.json().catch(() => null);
    const parsed = CreateReviewSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid review payload" },
        { status: 400 }
      );
    }

    const store = getStore();
    const collab = store.collaborations.find(
      (c) => c.id === parsed.data.collaborationId
    );
    if (
      !collab ||
      (collab.brandId !== auth.user.id && collab.creatorId !== auth.user.id)
    ) {
      return NextResponse.json(
        { error: "Only collaboration participants can submit reviews" },
        { status: 403 }
      );
    }

    const revieweeId =
      auth.user.id === collab.brandId ? collab.creatorId : collab.brandId;

    const review = {
      id: nextId("rev"),
      collaborationId: collab.id,
      reviewerId: auth.user.id,
      reviewerName: auth.user.fullName,
      revieweeId,
      rating: parsed.data.rating,
      comment: sanitizePlainText(parsed.data.comment, 800),
      createdAt: new Date().toISOString(),
    };
    await persistReview(review);

    return NextResponse.json({ review }, { status: 201 });
  });
}
