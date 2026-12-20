"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, Circle, Lock, Send, ShieldCheck, Sparkles } from "lucide-react";
import { CollaborationEscrowPanel } from "@/components/payments/CollaborationEscrowPanel";
import {
  AIGeneratedBadge,
  CrimsonCard,
  PrimaryButton,
  SecondaryButton,
  SilverBadge,
} from "@/components/ui/Primitives";
import {
  decryptE2EEMessage,
  deriveSharedAesKey,
  encryptE2EEMessage,
} from "@/lib/security/e2ee";
import { ensureLocalE2EEKeyPair } from "@/lib/security/e2ee-client-store";
import type { CollaborationAssistantOutput } from "@/lib/ai/schemas";
import type { CollaborationRecord, MessageRecord } from "@/types/collabconnect";

interface DisplayMessage extends MessageRecord {
  decryptedText: string;
}

export default function MessagesPage() {
  const [collabs, setCollabs] = useState<CollaborationRecord[]>([]);
  const [userId, setUserId] = useState<string>("");
  const [userRole, setUserRole] = useState<string>("brand");
  const [selectedId, setSelectedId] = useState<string>("");
  const [messages, setMessages] = useState<DisplayMessage[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [e2eeFingerprint, setE2eeFingerprint] = useState<string | null>(null);
  const [peerKeyJwk, setPeerKeyJwk] = useState<JsonWebKey | null>(null);
  const [ownPrivateKeyJwk, setOwnPrivateKeyJwk] = useState<JsonWebKey | null>(null);
  const [aiResult, setAiResult] = useState<CollaborationAssistantOutput | null>(
    null
  );
  const [aiError, setAiError] = useState<string | null>(null);
  const [loadingAI, setLoadingAI] = useState(false);

  async function initIdentityKeys(activeUserId: string) {
    if (!activeUserId || typeof indexedDB === "undefined") return null;
    const kp = await ensureLocalE2EEKeyPair(activeUserId);
    setOwnPrivateKeyJwk(kp.privateKeyJwk);
    setE2eeFingerprint(kp.fingerprint);
    await fetch("/api/e2ee/keys", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ publicKeyJwk: kp.publicKeyJwk }),
    }).catch(() => undefined);
    return kp;
  }

  async function loadCollabs() {
    const [res, sRes] = await Promise.all([
      fetch("/api/collaborations"),
      fetch("/api/auth/session"),
    ]);
    const data = await res.json();
    const sData = await sRes.json().catch(() => ({}));
    const uid = sData.user?.id ?? "";
    setUserId(uid);
    setUserRole(sData.user?.role ?? "brand");
    if (uid) {
      await initIdentityKeys(uid);
    }

    const list: CollaborationRecord[] = data.collaborations ?? [];
    setCollabs(list);
    if (list.length > 0 && !selectedId) {
      setSelectedId(list[0].id);
    }
  }

  async function loadMessages(collabId: string) {
    if (!collabId) return;
    const collab = collabs.find((c) => c.id === collabId);
    let activePeerKey: JsonWebKey | null = null;

    if (collab && userId) {
      const peerId = collab.brandId === userId ? collab.creatorId : collab.brandId;
      const kRes = await fetch(
        `/api/e2ee/keys?userId=${encodeURIComponent(peerId)}`
      );
      if (kRes.ok) {
        const kData = await kRes.json();
        activePeerKey = kData.keyRecord?.publicKeyJwk ?? null;
        setPeerKeyJwk(activePeerKey);
      }
    }

    const res = await fetch(
      `/api/messages?collaborationId=${encodeURIComponent(collabId)}`
    );
    if (res.ok) {
      const data = await res.json();
      const rawList: MessageRecord[] = data.messages ?? [];
      let sharedKey: CryptoKey | null = null;

      if (ownPrivateKeyJwk && activePeerKey) {
        sharedKey = await deriveSharedAesKey(ownPrivateKeyJwk, activePeerKey).catch(
          () => null
        );
      }

      const resolved: DisplayMessage[] = await Promise.all(
        rawList.map(async (m) => {
          if (m.e2ee && m.ciphertext && m.iv && sharedKey) {
            try {
              const plain = await decryptE2EEMessage(m.ciphertext, m.iv, sharedKey);
              return { ...m, decryptedText: plain };
            } catch {
              return {
                ...m,
                decryptedText: "[Encrypted message — device key mismatch]",
              };
            }
          }
          return { ...m, decryptedText: m.body };
        })
      );
      setMessages(resolved);
    }
  }

  useEffect(() => {
    loadCollabs();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (selectedId) {
      loadMessages(selectedId);
      setAiResult(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId, ownPrivateKeyJwk]);

  async function sendMessage(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedId || !newMessage.trim()) return;

    const text = newMessage.trim();
    let payload: Record<string, unknown> = {
      e2ee: false,
      collaborationId: selectedId,
      body: text,
    };

    if (ownPrivateKeyJwk && peerKeyJwk && e2eeFingerprint) {
      const sharedKey = await deriveSharedAesKey(ownPrivateKeyJwk, peerKeyJwk);
      const encrypted = await encryptE2EEMessage(text, sharedKey);
      payload = {
        e2ee: true,
        collaborationId: selectedId,
        ciphertext: encrypted.ciphertext,
        iv: encrypted.iv,
        senderKeyFingerprint: e2eeFingerprint,
      };
    }

    const res = await fetch("/api/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      setNewMessage("");
      await loadMessages(selectedId);
    }
  }

  async function toggleChecklist(itemId: string) {
    if (!selectedId) return;
    await fetch("/api/collaborations", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ collaborationId: selectedId, itemId }),
    });
    await loadCollabs();
  }

  async function askAssistant(promptText: string) {
    if (!selectedId) return;
    setLoadingAI(true);
    setAiError(null);
    try {
      const res = await fetch("/api/ai/collaborate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ collaborationId: selectedId, prompt: promptText }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAiError(data.error ?? "AI Collaboration Assistant unavailable.");
        return;
      }
      setAiResult(data.data);
    } finally {
      setLoadingAI(false);
    }
  }

  const activeCollab = collabs.find((c) => c.id === selectedId) ?? null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <SilverBadge className="mb-2">Authorized Participant Workspace</SilverBadge>
          <h1 className="cc-silver-text text-3xl font-bold">
            Messages &amp; AI Collaboration Assistant
          </h1>
          <p className="mt-1 text-sm text-[#A1A1AA]">
            Protected with End-to-End Encryption (ECDH P-256 + AES-256-GCM) when
            both participants have active device keys.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <SilverBadge className="border-[#EF4444]/45 bg-[#0F0F12]">
            <ShieldCheck className="h-3.5 w-3.5 text-[#EF4444]" />
            {peerKeyJwk && ownPrivateKeyJwk
              ? "E2EE Active (Zero-Knowledge Server)"
              : "Device Key Ready"}
          </SilverBadge>
          {e2eeFingerprint && (
            <SilverBadge>Key: {e2eeFingerprint.slice(0, 11)}…</SilverBadge>
          )}
        </div>
      </div>

      {collabs.length === 0 ? (
        <CrimsonCard>
          <p className="text-sm text-[#A1A1AA]">
            No active collaborations found for this account. Switch to VoltEdge
            Brand or Rohan Kulkarni Creator in the top bar to test an authorized
            collaboration thread.
          </p>
        </CrimsonCard>
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Left: Thread & Deliverables */}
          <div className="space-y-5 lg:col-span-2">
            {activeCollab && (
              <CrimsonCard interactive={false}>
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-lg font-bold text-white">
                      {activeCollab.campaignTitle}
                    </h2>
                    <p className="text-xs text-[#A1A1AA]">
                      {activeCollab.brandName} ↔ {activeCollab.creatorName}
                    </p>
                  </div>
                  <SilverBadge>{activeCollab.status}</SilverBadge>
                </div>

                {/* Messages */}
                <div className="max-h-72 space-y-2.5 overflow-y-auto rounded-lg border border-white/15 bg-[#050505] p-3">
                  {messages.map((m) => (
                    <div
                      key={m.id}
                      className="rounded-lg border border-white/10 bg-[#0F0F12] p-3 text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <span className="flex items-center gap-1.5 font-semibold text-white">
                          {m.e2ee && (
                            <Lock
                              className="h-3 w-3 text-[#EF4444]"
                              aria-label="End-to-End Encrypted"
                            />
                          )}
                          {m.senderName}{" "}
                          <span className="text-[#EF4444]">({m.senderRole})</span>
                        </span>
                        <span className="text-[10px] text-[#A1A1AA]">
                          {new Date(m.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      <p className="mt-1 text-white/90">{m.decryptedText}</p>
                    </div>
                  ))}
                </div>

                <form onSubmit={sendMessage} className="mt-3 flex gap-2">
                  <input
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    placeholder={
                      peerKeyJwk && ownPrivateKeyJwk
                        ? "Write an end-to-end encrypted message..."
                        : "Write a collaboration message..."
                    }
                    className="flex-1 rounded-lg border border-white/15 bg-[#050505] px-3 py-2 text-xs text-white focus:border-[#EF4444] focus:outline-none"
                  />
                  <PrimaryButton type="submit">
                    <Send className="h-3.5 w-3.5" />
                    Send
                  </PrimaryButton>
                </form>

                {/* Deliverables Checklist */}
                <div className="mt-5 border-t border-white/10 pt-4">
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#D4D4D8]">
                    Deliverables Checklist
                  </p>
                  <div className="space-y-2">
                    {activeCollab.deliverablesChecklist.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => toggleChecklist(item.id)}
                        className="flex w-full items-center gap-2 rounded-lg border border-white/10 bg-[#0A0A0C] px-3 py-2 text-left text-xs text-white hover:border-[#EF4444]/60"
                      >
                        {item.done ? (
                          <CheckCircle2 className="h-4 w-4 text-[#D4D4D8]" />
                        ) : (
                          <Circle className="h-4 w-4 text-[#EF4444]" />
                        )}
                        <span className={item.done ? "line-through text-[#A1A1AA]" : ""}>
                          {item.label}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </CrimsonCard>
            )}
          </div>

          {/* Right: Escrow Panel + AI Collaboration Assistant */}
          <div className="space-y-6">
            {activeCollab && (
              <CollaborationEscrowPanel
                collaborationId={activeCollab.id}
                userRole={userRole}
              />
            )}

            <CrimsonCard interactive={false} className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-1.5 text-base font-semibold text-white">
                  <Sparkles className="h-4 w-4 text-[#EF4444]" />
                  AI Collaboration Assistant
                </h2>
                <AIGeneratedBadge label="Scoped" />
              </div>

              <div className="flex flex-wrap gap-2">
                <SecondaryButton
                  type="button"
                  disabled={loadingAI}
                  onClick={() =>
                    askAssistant("Summarize discussion, pending tasks, and revision notes")
                  }
                  className="w-full justify-start text-xs"
                >
                  Summarize Thread &amp; Pending Tasks
                </SecondaryButton>
                <SecondaryButton
                  type="button"
                  disabled={loadingAI}
                  onClick={() => askAssistant("Draft a professional follow-up message")}
                  className="w-full justify-start text-xs"
                >
                  Draft Professional Reply
                </SecondaryButton>
              </div>

              {aiError && <p className="text-xs text-[#EF4444]">{aiError}</p>}

              {aiResult && (
                <div className="space-y-3 text-xs">
                  <div className="rounded-lg border border-white/10 bg-[#050505] p-3">
                    <p className="font-semibold text-[#D4D4D8]">Summary</p>
                    <p className="mt-1 text-white/90">{aiResult.summary}</p>
                  </div>

                  <div className="rounded-lg border border-white/10 bg-[#050505] p-3">
                    <p className="font-semibold text-[#D4D4D8]">
                      Revision Action Items
                    </p>
                    <ul className="mt-1 list-disc pl-4 text-[#A1A1AA]">
                      {aiResult.revisionActionItems.map((r) => (
                        <li key={r}>{r}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-lg border border-white/10 bg-[#050505] p-3">
                    <p className="font-semibold text-[#D4D4D8]">
                      Editable Draft Message
                    </p>
                    <p className="mt-1 text-white/90">{aiResult.draftMessage}</p>
                    <button
                      type="button"
                      onClick={() => setNewMessage(aiResult.draftMessage)}
                      className="mt-2 text-[11px] font-semibold text-[#EF4444] hover:underline"
                    >
                      Copy to Message Box
                    </button>
                  </div>

                  <div className="flex items-start gap-2 rounded-lg border border-white/15 bg-[#050505] p-2.5 text-[11px] text-[#A1A1AA]">
                    <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#EF4444]" />
                    <span>{aiResult.blockedActionsNotice}</span>
                  </div>
                </div>
              )}
            </CrimsonCard>
          </div>
        </div>
      )}
    </div>
  );
}
