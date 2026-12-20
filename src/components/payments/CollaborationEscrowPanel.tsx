"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, Lock, ShieldCheck, Wallet } from "lucide-react";
import {
  CrimsonCard,
  PrimaryButton,
  SecondaryButton,
  SilverBadge,
} from "@/components/ui/Primitives";
import type { EscrowPaymentRecord } from "@/types/collabconnect";

export function CollaborationEscrowPanel({
  collaborationId,
  userRole,
}: {
  collaborationId: string;
  userRole: string;
}) {
  const [items, setItems] = useState<EscrowPaymentRecord[]>([]);
  const [amountInr, setAmountInr] = useState(4500);
  const [upiId, setUpiId] = useState("");
  const [holderName, setHolderName] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  async function load() {
    const res = await fetch(
      `/api/payments/escrow?collaborationId=${encodeURIComponent(collaborationId)}`
    );
    if (res.ok) {
      const data = await res.json();
      setItems(data.escrowPayments ?? []);
    }

    if (userRole === "creator") {
      const pRes = await fetch("/api/payments/payout-account");
      if (pRes.ok) {
        const pData = await pRes.json();
        if (pData.payoutAccount) {
          setUpiId(pData.payoutAccount.upiId ?? "");
          setHolderName(pData.payoutAccount.accountHolderName ?? "");
        }
      }
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [collaborationId, userRole]);

  async function fundEscrow(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setMsg(null);
    setErr(null);

    try {
      const createRes = await fetch("/api/payments/escrow", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          collaborationId,
          grossAmountInr: Number(amountInr),
        }),
      });
      const createData = await createRes.json().catch(() => ({}));
      if (!createRes.ok) {
        setErr(createData.error ?? "Could not create escrow order.");
        return;
      }

      if (createData.sandboxMode) {
        const confirmRes = await fetch("/api/payments/escrow", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "confirm_funding",
            escrowId: createData.escrow.id,
            razorpayOrderId: createData.escrow.providerOrderId,
            razorpayPaymentId: `pay_esc_sandbox_${Date.now().toString(36)}`,
            razorpaySignature: "sandbox_verified",
          }),
        });
        if (!confirmRes.ok) {
          setErr("Could not confirm sandbox escrow funding.");
          return;
        }
        setMsg(
          `Escrow funded (₹${createData.escrow.grossAmountInr.toLocaleString("en-IN")}). Release only after reviewing deliverables.`
        );
        await load();
        return;
      }

      setMsg(
        `Razorpay Order ${createData.escrow.providerOrderId} created. Complete payment in Checkout.`
      );
      await load();
    } finally {
      setBusy(false);
    }
  }

  async function releasePayout(escrowId: string) {
    if (busy) return;
    setBusy(true);
    setMsg(null);
    setErr(null);
    try {
      const res = await fetch("/api/payments/escrow", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "release_payout",
          escrowId,
          brandApproved: true,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErr(data.error ?? "Could not release payout.");
        return;
      }
      setMsg("Deliverables approved & creator payout released.");
      await load();
    } finally {
      setBusy(false);
    }
  }

  async function savePayoutUpi(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setMsg(null);
    setErr(null);
    try {
      const res = await fetch("/api/payments/payout-account", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          accountHolderName: holderName,
          upiId,
          bankLast4: "",
          ifscCode: "",
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErr(data.error ?? "Could not save payout UPI.");
        return;
      }
      setMsg("Payout UPI account saved securely.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <CrimsonCard interactive={false} className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 text-base font-semibold text-white">
          <Wallet className="h-4 w-4 text-[#EF4444]" />
          Escrow &amp; Creator Payout
        </h3>
        <SilverBadge>Human-Approved Only</SilverBadge>
      </div>

      {items.length > 0 ? (
        <div className="space-y-2.5 text-xs">
          {items.map((e) => (
            <div
              key={e.id}
              className="rounded-lg border border-white/15 bg-[#050505]/80 p-3"
            >
              <div className="flex items-center justify-between">
                <span className="font-semibold text-white">
                  Gross: ₹{e.grossAmountInr.toLocaleString("en-IN")}
                </span>
                <SilverBadge>{e.status}</SilverBadge>
              </div>
              <p className="mt-1 text-[#A1A1AA]">
                Platform Fee ({e.platformFeePercent}%): ₹
                {e.platformFeeInr.toLocaleString("en-IN")} • Creator Net Payout:{" "}
                <strong className="text-white">
                  ₹{e.creatorPayoutInr.toLocaleString("en-IN")}
                </strong>
              </p>

              {(userRole === "brand" || userRole === "admin") &&
                e.status === "escrow_funded" && (
                  <PrimaryButton
                    type="button"
                    disabled={busy}
                    onClick={() => releasePayout(e.id)}
                    className="mt-3 w-full py-2 text-xs"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Approve Deliverables &amp; Release Payout
                  </PrimaryButton>
                )}
            </div>
          ))}
        </div>
      ) : (
        <p className="text-xs text-[#A1A1AA]">
          No escrow funded for this collaboration yet.
        </p>
      )}

      {(userRole === "brand" || userRole === "admin") && (
        <form onSubmit={fundEscrow} className="flex gap-2">
          <input
            type="number"
            min={100}
            value={amountInr}
            onChange={(e) => setAmountInr(Number(e.target.value))}
            className="w-32 rounded-lg border border-white/15 bg-[#050505] px-3 py-2 text-xs text-white"
          />
          <SecondaryButton type="submit" disabled={busy} className="flex-1 py-2 text-xs">
            <ShieldCheck className="h-3.5 w-3.5 text-[#EF4444]" />
            {busy ? "Processing..." : "Fund Escrow (₹)"}
          </SecondaryButton>
        </form>
      )}

      {userRole === "creator" && (
        <form
          onSubmit={savePayoutUpi}
          className="space-y-2 border-t border-white/10 pt-3"
        >
          <p className="text-[11px] font-semibold text-[#D4D4D8]">
            Your Payout Destination (UPI)
          </p>
          <input
            required
            value={holderName}
            onChange={(e) => setHolderName(e.target.value)}
            placeholder="Account Holder Name"
            className="w-full rounded-lg border border-white/15 bg-[#050505] px-3 py-1.5 text-xs text-white"
          />
          <div className="flex gap-2">
            <input
              required
              value={upiId}
              onChange={(e) => setUpiId(e.target.value)}
              placeholder="yourname@upi"
              className="flex-1 rounded-lg border border-white/15 bg-[#050505] px-3 py-1.5 text-xs text-white"
            />
            <SecondaryButton type="submit" disabled={busy} className="py-1.5 text-xs">
              Save UPI
            </SecondaryButton>
          </div>
        </form>
      )}

      <p className="flex items-center gap-1.5 text-[11px] text-[#A1A1AA]">
        <Lock className="h-3 w-3 text-[#EF4444]" />
        AI cannot release payouts or approve deliverables.
      </p>

      {msg && <p className="text-xs text-[#D4D4D8]">{msg}</p>}
      {err && <p className="text-xs text-[#EF4444]">{err}</p>}
    </CrimsonCard>
  );
}
