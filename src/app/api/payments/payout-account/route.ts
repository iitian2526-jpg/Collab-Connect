import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getStore } from "@/lib/data/store";
import { requireUser, withApiErrorBoundary } from "@/lib/security/api-guard";
import { sanitizePlainText } from "@/lib/security/sanitize";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

const PayoutAccountSchema = z.object({
  accountHolderName: z.string().min(2).max(100),
  upiId: z
    .string()
    .regex(/^[a-zA-Z0-9._-]{2,64}@[a-zA-Z]{2,32}$/, "Invalid UPI ID format (e.g. name@upi).")
    .or(z.literal("")),
  bankLast4: z
    .string()
    .regex(/^\d{4}$/, "Enter only the last 4 digits of your bank account.")
    .or(z.literal("")),
  ifscCode: z
    .string()
    .regex(/^[A-Z]{4}0[A-Z0-9]{6}$/, "Invalid IFSC code (e.g. HDFC0000123).")
    .or(z.literal("")),
});

export async function GET() {
  return withApiErrorBoundary(async () => {
    const auth = await requireUser(["creator", "admin"]);
    if (!auth.ok) return auth.response;

    const store = getStore();
    const account =
      store.payoutAccounts.find((a) => a.userId === auth.user.id) ?? null;
    return NextResponse.json({ payoutAccount: account });
  });
}

export async function PUT(req: NextRequest) {
  return withApiErrorBoundary(async () => {
    const auth = await requireUser(["creator"]);
    if (!auth.ok) return auth.response;

    const raw = await req.json().catch(() => null);
    const parsed = PayoutAccountSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid payout details." },
        { status: 400 }
      );
    }

    if (!parsed.data.upiId && !(parsed.data.bankLast4 && parsed.data.ifscCode)) {
      return NextResponse.json(
        { error: "Provide either a valid UPI ID or Bank IFSC + last 4 digits." },
        { status: 400 }
      );
    }

    const store = getStore();
    const updated = {
      userId: auth.user.id,
      accountHolderName: sanitizePlainText(parsed.data.accountHolderName, 100),
      upiId: parsed.data.upiId.trim().toLowerCase(),
      bankLast4: parsed.data.bankLast4.trim(),
      ifscCode: parsed.data.ifscCode.trim().toUpperCase(),
      kycStatus: "pending" as const,
      updatedAt: new Date().toISOString(),
    };

    const idx = store.payoutAccounts.findIndex((a) => a.userId === auth.user.id);
    if (idx >= 0) store.payoutAccounts[idx] = updated;
    else store.payoutAccounts.unshift(updated);

    const admin = createSupabaseAdminClient();
    if (admin) {
      await admin.from("creator_payout_accounts").upsert({
        user_id: updated.userId,
        account_holder_name: updated.accountHolderName,
        upi_id: updated.upiId,
        bank_last4: updated.bankLast4,
        ifsc_code: updated.ifscCode,
        kyc_status: updated.kycStatus,
        updated_at: updated.updatedAt,
      });
    }

    return NextResponse.json({ payoutAccount: updated });
  });
}
