"use client";

import React, { useState } from "react";
import Link from "next/link";
import { UserPlus } from "lucide-react";
import { CrimsonCard, PrimaryButton } from "@/components/ui/Primitives";
import { ThemeEmblem } from "@/components/ui/ThemeEmblem";

const COUNTRY_CODES = [
  { code: "+91", label: "+91 (IN)" },
  { code: "+1", label: "+1 (US)" },
  { code: "+44", label: "+44 (UK)" },
  { code: "+971", label: "+971 (UAE)" },
];

export default function SignupPage() {
  const [role, setRole] = useState<"creator" | "brand">("creator");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [countryCode, setCountryCode] = useState("+91");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [password, setPassword] = useState("");
  const [aiOptIn, setAiOptIn] = useState(true);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;
    setLoading(true);
    setStatus(null);
    setError(null);
    setErrorCode(null);

    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          role,
          fullName,
          email,
          password,
          countryCode,
          phoneNumber,
          aiPersonalizationOptIn: aiOptIn,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Unable to register account.");
        setErrorCode(typeof data.errorCode === "string" ? data.errorCode : null);
        return;
      }
      setStatus(data.message ?? "Registration submitted.");
    } catch {
      setError("Network error while creating account. Please try again.");
      setErrorCode("NETWORK_ERROR");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md py-8">
      <CrimsonCard interactive={false} className="p-6 backdrop-blur-md sm:p-8">
        <div className="mb-6 flex flex-col items-center text-center">
          <ThemeEmblem size={46} className="mb-3" />
          <h1 className="cc-silver-text text-2xl font-bold">
            Join CollabConnect
          </h1>
          <p className="mt-1 text-xs text-[#A1A1AA]">
            Choose your marketplace role and AI personalization preferences
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-2">
            {(["creator", "brand"] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRole(r)}
                className={`rounded-lg border px-3 py-2.5 text-xs font-semibold capitalize transition ${
                  role === r
                    ? "border-[#EF4444] bg-[#991B1B]/35 text-white"
                    : "border-white/15 bg-[#050505] text-[#A1A1AA]"
                }`}
              >
                {r} Account
              </button>
            ))}
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#D4D4D8]">
              Full Name / Brand Name
            </label>
            <input
              required
              minLength={2}
              maxLength={100}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder={role === "creator" ? "Rohan Kulkarni" : "VoltEdge Tech"}
              className="w-full rounded-lg border border-white/15 bg-[#050505] px-3 py-2 text-sm text-white focus:border-[#EF4444] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#D4D4D8]">
              Work Email
            </label>
            <input
              required
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@company.com"
              className="w-full rounded-lg border border-white/15 bg-[#050505] px-3 py-2 text-sm text-white focus:border-[#EF4444] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#D4D4D8]">
              Mobile Number (Optional — for SMS/WhatsApp recovery)
            </label>
            <div className="flex gap-2">
              <select
                aria-label="Country code"
                value={countryCode}
                onChange={(e) => setCountryCode(e.target.value)}
                className="w-28 rounded-lg border border-white/15 bg-[#050505] px-2 py-2 text-xs text-white"
              >
                {COUNTRY_CODES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.label}
                  </option>
                ))}
              </select>
              <input
                type="tel"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                placeholder="9800000001"
                className="flex-1 rounded-lg border border-white/15 bg-[#050505] px-3 py-2 text-sm text-white focus:border-[#EF4444] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#D4D4D8]">
              Password (10+ chars, upper, lower, number, symbol)
            </label>
            <input
              required
              type="password"
              minLength={10}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••••"
              className="w-full rounded-lg border border-white/15 bg-[#050505] px-3 py-2 text-sm text-white focus:border-[#EF4444] focus:outline-none"
            />
          </div>

          <label className="flex items-start gap-2.5 rounded-lg border border-white/15 bg-[#050505] p-3 text-xs text-[#A1A1AA]">
            <input
              type="checkbox"
              checked={aiOptIn}
              onChange={(e) => setAiOptIn(e.target.checked)}
              className="mt-0.5 accent-[#DC2626]"
            />
            <span>
              Allow responsible AI personalization using my non-sensitive public
              profile and collaboration outcomes (optional; private messages and
              payment info are never used).
            </span>
          </label>

          <PrimaryButton type="submit" disabled={loading} className="w-full">
            <UserPlus className="h-4 w-4" />
            {loading ? "Creating Account..." : `Create ${role} Account`}
          </PrimaryButton>
        </form>

        {status && <p className="mt-3 text-center text-xs text-[#D4D4D8]">{status}</p>}
        {error && (
          <div className="mt-3 rounded-lg border border-[#EF4444]/40 bg-[#991B1B]/15 p-3 text-center text-xs text-[#FCA5A5]">
            <p>{error}</p>
            {(errorCode === "ALREADY_REGISTERED" || errorCode === "DUPLICATE_PHONE") && (
              <div className="mt-2 flex items-center justify-center gap-3 text-[11px]">
                <Link href="/login" className="font-semibold text-white underline">
                  Go to Sign in
                </Link>
                <Link href="/forgot-password" className="font-semibold text-[#EF4444] underline">
                  Reset Password
                </Link>
              </div>
            )}
          </div>
        )}

        <p className="mt-4 text-center text-xs text-[#A1A1AA]">
          Already registered?{" "}
          <Link
            href="/login"
            className="font-semibold text-[#EF4444] hover:underline"
          >
            Sign in
          </Link>
        </p>
      </CrimsonCard>
    </div>
  );
}
