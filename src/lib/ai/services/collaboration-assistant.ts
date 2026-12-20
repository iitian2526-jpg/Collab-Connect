import { executeStructuredAI } from "@/lib/ai/provider";
import {
  checkAIGuardrails,
  recordAIUsage,
  wrapUntrustedData,
} from "@/lib/ai/guardrails";
import {
  CollaborationAssistantOutput,
  CollaborationAssistantOutputSchema,
} from "@/lib/ai/schemas";
import { getStore } from "@/lib/data/store";
import { UserProfile } from "@/types/collabconnect";

export async function runCollaborationAssistant(
  user: UserProfile,
  collaborationId: string,
  prompt: string
): Promise<
  | {
      ok: true;
      data: CollaborationAssistantOutput;
      provider: string;
      usedFallback: boolean;
      notice: string;
    }
  | { ok: false; error: string; statusCode: number }
> {
  const store = getStore();
  const collab = store.collaborations.find((c) => c.id === collaborationId);

  // Strict authorization enforcement (Section 13.E & 13.K #9)
  if (!collab || (collab.brandId !== user.id && collab.creatorId !== user.id)) {
    return {
      ok: false,
      error: "Unauthorized: You may only access AI assistance for collaborations you participate in.",
      statusCode: 403,
    };
  }

  const guardrail = checkAIGuardrails(user, "collab");
  if (!guardrail.allowed) {
    return {
      ok: false,
      error: guardrail.reason ?? "Collaboration assistant unavailable",
      statusCode: guardrail.statusCode ?? 503,
    };
  }

  const campaign = store.campaigns.find((c) => c.id === collab.campaignId);
  const messages = store.messages.filter((m) => m.collaborationId === collab.id);
  const startedAt = Date.now();

  const pendingTasks = collab.deliverablesChecklist
    .filter((d) => !d.done)
    .map((d) => d.label);

  const deterministicFallback = (): CollaborationAssistantOutput => {
    const revisionActionItems = collab.revisionNotes
      ? collab.revisionNotes
          .split(/[.!]+/)
          .map((s) => s.trim())
          .filter((s) => s.length > 6)
      : ["No active revision notes recorded."];

    const counterpart =
      user.id === collab.brandId ? collab.creatorName : collab.brandName;

    return {
      summary: `Collaboration "${collab.campaignTitle}" (${collab.status}) between ${collab.brandName} and ${collab.creatorName}. ${messages.length} message(s) exchanged; ${pendingTasks.length} deliverable(s) pending.`,
      requirementHighlights: [
        ...(campaign?.deliverables ?? []),
        campaign?.contentRequirements ? `Requirements: ${campaign.contentRequirements}` : "",
      ].filter(Boolean),
      draftMessage:
        user.role === "creator"
          ? `Hi ${counterpart} team, thank you for the feedback! I am updating the draft to address: ${revisionActionItems[0] ?? "the checklist items"} and will share the updated cut shortly.`
          : `Hi ${counterpart}, thanks for the update on ${collab.campaignTitle}. Looking forward to reviewing the next deliverable once ready.`,
      suggestedChecklist: collab.deliverablesChecklist.map(
        (d) => `${d.done ? "[Done]" : "[Pending]"} ${d.label}`
      ),
      revisionActionItems,
      pendingTasks:
        pendingTasks.length > 0 ? pendingTasks : ["All deliverables marked complete."],
      blockedActionsNotice:
        "Safety boundary: AI cannot approve content, accept offers, complete collaborations, or execute payments. Human confirmation is always required.",
    };
  };

  const result = await executeStructuredAI<CollaborationAssistantOutput>({
    systemPrompt:
      "You are an authorized Collaboration Workflow Assistant. Summarize only the provided collaboration thread, clarify campaign requirements & revision feedback, and draft editable messages. You MUST NEVER approve content, accept offers, complete collaborations, or process payments.",
    userPrompt: [
      wrapUntrustedData("user_prompt", prompt || "Summarize status and pending tasks"),
      wrapUntrustedData(
        "collaboration_context",
        JSON.stringify({
          title: collab.campaignTitle,
          status: collab.status,
          checklist: collab.deliverablesChecklist,
          revisionNotes: collab.revisionNotes,
          requirements: campaign?.contentRequirements ?? "",
          messages: messages.map((m) => ({
            sender: m.senderName,
            role: m.senderRole,
            body: m.e2ee
              ? "[End-to-End Encrypted — readable only on participant devices]"
              : m.body,
          })),
        })
      ),
    ].join("\n"),
    schema: CollaborationAssistantOutputSchema,
    deterministicFallback,
  });

  recordAIUsage({
    userId: user.id,
    feature: "collab",
    provider: result.provider,
    model: result.model,
    promptTokens: result.promptTokens,
    completionTokens: result.completionTokens,
    estimatedCostUsd: result.estimatedCostUsd,
    latencyMs: Date.now() - startedAt,
    status: result.usedFallback ? "fallback" : "success",
  });

  return {
    ok: true,
    data: {
      ...result.data,
      blockedActionsNotice:
        "Safety boundary: AI cannot approve content, accept offers, complete collaborations, or execute payments.",
    },
    provider: result.provider,
    usedFallback: result.usedFallback,
    notice: "AI Collaboration Summary — Scoped strictly to authorized collaboration participants.",
  };
}
