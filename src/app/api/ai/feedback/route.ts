import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  recordPlatformSignal,
  submitRecommendationFeedback,
} from "@/lib/ai/services/learning-service";
import { requireUser, withApiErrorBoundary } from "@/lib/security/api-guard";

const FeedbackSchema = z.object({
  contextType: z.enum([
    "creator_match",
    "campaign_match",
    "profile_suggestion",
    "proposal",
    "collaboration",
  ]),
  targetId: z.string().min(1).max(64),
  rating: z.enum(["helpful", "inaccurate"]),
  reason: z.string().max(500).default(""),
});

const SignalSchema = z.object({
  signalType: z.enum(["profile_visit", "contact"]),
  creatorId: z.string().max(64).optional(),
  campaignId: z.string().max(64).optional(),
});

export async function POST(req: NextRequest) {
  return withApiErrorBoundary(async () => {
    const auth = await requireUser();
    if (!auth.ok) return auth.response;

    const raw = await req.json().catch(() => null);

    if (raw && typeof raw === "object" && "signalType" in raw) {
      const parsedSignal = SignalSchema.safeParse(raw);
      if (!parsedSignal.success) {
        return NextResponse.json({ error: "Invalid signal" }, { status: 400 });
      }
      const recorded = recordPlatformSignal(
        auth.user,
        parsedSignal.data.signalType,
        {
          creatorId: parsedSignal.data.creatorId,
          campaignId: parsedSignal.data.campaignId,
        }
      );
      return NextResponse.json({ recorded });
    }

    const parsed = FeedbackSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid feedback submission" },
        { status: 400 }
      );
    }

    const feedback = submitRecommendationFeedback(auth.user, parsed.data);
    return NextResponse.json({ feedback }, { status: 201 });
  });
}
