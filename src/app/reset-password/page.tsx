"use client";

import React, { useState } from "react";
import Link from "next/link";
import { KeyRound } from "lucide-react";
import { CrimsonCard, PrimaryButton } from "@/components/ui/Primitives";

export default function ResetPasswordPage() {
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    setError(null);
    setStatus(null);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ newPassword }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Unable to update password.");
        return;
      }
      setStatus(data.message ?? "Password updated. Please sign in again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md py-8">
      <CrimsonCard interactive={false} className="p-6 backdrop-blur-md sm:p-8">
        <h1 className="cc-silver-text text-2xl font-bold">
          Set New Password
        </h1>
        <p className="mt-1 text-xs text-[#A1A1AA]">
          Use at least 10 characters with uppercase, lowercase, number, and symbol.
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-[#D4D4D8]">
              New Password
            </label>
            <input
              required
              type="password"
              minLength={10}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full rounded-lg border border-white/15 bg-[#050505] px-3 py-2 text-sm text-white focus:border-[#EF4444] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[#D4D4D8]">
              Confirm New Password
            </label>
            <input
              required
              type="password"
              minLength={10}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full rounded-lg border border-white/15 bg-[#050505] px-3 py-2 text-sm text-white focus:border-[#EF4444] focus:outline-none"
            />
          </div>

          <PrimaryButton type="submit" disabled={loading} className="w-full">
            <KeyRound className="h-4 w-4" />
            {loading ? "Updating..." : "Update Password"}
          </PrimaryButton>
        </form>

        {status && (
          <p className="mt-4 text-xs text-[#D4D4D8]">
            {status}{" "}
            <Link href="/login" className="font-semibold text-[#EF4444] underline">
              Go to Login
            </Link>
          </p>
        )}
        {error && <p className="mt-4 text-xs text-[#EF4444]">{error}</p>}
      </CrimsonCard>
    </div>
  );
}
