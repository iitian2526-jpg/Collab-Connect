"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { KeyRound, Mail, Phone, ShieldCheck, X } from "lucide-react";
import { FilterTabs } from "@/components/motion/FilterTabs";
import {
  CrimsonCard,
  PrimaryButton,
  SecondaryButton,
} from "@/components/ui/Primitives";

const CHANNEL_TABS = [
  { value: "email", label: "Email Reset" },
  { value: "sms", label: "Mobile Number (OTP)" },
];

const COUNTRY_CODES = [
  { code: "+91", label: "+91 (IN)" },
  { code: "+1", label: "+1 (US/CA)" },
  { code: "+44", label: "+44 (UK)" },
  { code: "+971", label: "+971 (UAE)" },
  { code: "+65", label: "+65 (SG)" },
  { code: "+61", label: "+61 (AU)" },
];

export function ForgotPasswordFlow({
  onClose,
}: {
  onClose?: () => void;
}) {
  const [channel, setChannel] = useState<"email" | "sms">("email");
  const [step, setStep] = useState<"request" | "verify" | "reset" | "done">("request");

  const [email, setEmail] = useState("");
  const [countryCode, setCountryCode] = useState("+91");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [cooldownSec, setCooldownSec] = useState(0);
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [smsUnavailable, setSmsUnavailable] = useState(false);

  useEffect(() => {
    if (cooldownSec <= 0) return;
    const id = window.setInterval(() => {
      setCooldownSec((s) => (s > 1 ? s - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [cooldownSec]);

  async function handleRequestCode(e: React.FormEvent) {
    e.preventDefault();
    if (loading || cooldownSec > 0) return;
    setLoading(true);
    setError(null);
    setFeedback(null);

    try {
      const endpoint =
        channel === "email"
          ? "/api/auth/forgot-password/email"
          : "/api/auth/forgot-password/mobile";
      const payload =
        channel === "email"
          ? { email }
          : { countryCode, phoneNumber };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (typeof data.cooldownRemainingSec === "number") {
          setCooldownSec(data.cooldownRemainingSec);
        }
        if (data.smsConfigured === false) {
          setSmsUnavailable(true);
        }
        setError(data.error ?? "Unable to process reset request.");
        return;
      }

      setSmsUnavailable(false);

      setCooldownSec(60);
      setFeedback(
        data.message ??
          "If an account matches those details, a verification code has been sent."
      );
      setStep("verify");
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/auth/forgot-password/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          channel,
          email: channel === "email" ? email : undefined,
          countryCode: channel === "sms" ? countryCode : undefined,
          phoneNumber: channel === "sms" ? phoneNumber : undefined,
          otp,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Verification failed.");
        return;
      }
      setFeedback("Code verified. Choose a strong new password below.");
      setStep("reset");
    } finally {
      setLoading(false);
    }
  }

  async function handleResetPassword(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ newPassword }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Could not reset password.");
        return;
      }
      setFeedback(
        data.message ?? "Password updated and active sessions revoked."
      );
      setStep("done");
    } finally {
      setLoading(false);
    }
  }

  return (
    <CrimsonCard interactive={false} className="relative p-6 backdrop-blur-md sm:p-7">
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Close Forgot Password"
          className="absolute right-4 top-4 rounded-lg border border-white/15 bg-[#050505] p-1.5 text-[#A1A1AA] hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      )}

      <div className="mb-5 space-y-2">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#EF4444]">
          <ShieldCheck className="h-4 w-4" />
          Account Recovery
        </div>
        <h2 className="cc-silver-text text-2xl font-bold">Forgot Password</h2>
        <p className="text-xs text-[#A1A1AA]">
          Recover your account securely via Email or E.164 Mobile OTP. Codes expire
          in 10 minutes with a 60-second resend cooldown.
        </p>
      </div>

      {step === "request" && (
        <div className="space-y-4">
          <FilterTabs
            options={CHANNEL_TABS}
            value={channel}
            layoutId="forgot-channel-pill"
            onChange={(val) => {
              setChannel(val as "email" | "sms");
              setError(null);
              setFeedback(null);
            }}
          />

          <form onSubmit={handleRequestCode} className="space-y-4">
            {channel === "email" ? (
              <div>
                <label className="mb-1 flex items-center gap-1.5 text-xs font-medium text-[#D4D4D8]">
                  <Mail className="h-3.5 w-3.5 text-[#EF4444]" />
                  Registered Email Address
                </label>
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-lg border border-white/15 bg-[#050505] px-3 py-2 text-sm text-white focus:border-[#EF4444] focus:outline-none"
                />
              </div>
            ) : (
              <div className="space-y-2">
                <label className="flex items-center gap-1.5 text-xs font-medium text-[#D4D4D8]">
                  <Phone className="h-3.5 w-3.5 text-[#EF4444]" />
                  Registered Mobile Number (SMS / WhatsApp OTP)
                </label>
                <div className="flex gap-2">
                  <select
                    aria-label="Country code"
                    value={countryCode}
                    onChange={(e) => setCountryCode(e.target.value)}
                    className="w-32 rounded-lg border border-white/15 bg-[#050505] px-2.5 py-2 text-xs text-white focus:border-[#EF4444] focus:outline-none"
                  >
                    {COUNTRY_CODES.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                  <input
                    required
                    type="tel"
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    placeholder="9800000001"
                    className="flex-1 rounded-lg border border-white/15 bg-[#050505] px-3 py-2 text-sm text-white focus:border-[#EF4444] focus:outline-none"
                  />
                </div>
              </div>
            )}

            <PrimaryButton
              type="submit"
              disabled={loading || cooldownSec > 0}
              className="w-full"
            >
              {loading
                ? "Sending..."
                : cooldownSec > 0
                  ? `Wait ${cooldownSec}s`
                  : channel === "email"
                    ? "Send Email Reset Code"
                    : "Send Mobile OTP"}
            </PrimaryButton>
          </form>
        </div>
      )}

      {step === "verify" && (
        <form onSubmit={handleVerifyOtp} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-[#D4D4D8]">
              6-Digit Verification Code
            </label>
            <input
              required
              inputMode="numeric"
              maxLength={6}
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
              placeholder="123456"
              className="w-full rounded-lg border border-white/15 bg-[#050505] px-3 py-2 text-center text-lg font-bold tracking-[0.4em] text-white focus:border-[#EF4444] focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <PrimaryButton type="submit" disabled={loading} className="flex-1">
              {loading ? "Verifying..." : "Verify Code"}
            </PrimaryButton>
            <SecondaryButton
              type="button"
              disabled={loading || cooldownSec > 0}
              onClick={handleRequestCode}
              className="text-xs"
            >
              {cooldownSec > 0 ? `Resend (${cooldownSec}s)` : "Resend Code"}
            </SecondaryButton>
          </div>
        </form>
      )}

      {step === "reset" && (
        <form onSubmit={handleResetPassword} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-[#D4D4D8]">
              New Password (10+ chars, upper, lower, number, symbol)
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
            {loading ? "Updating Password..." : "Reset Password & Revoke Old Sessions"}
          </PrimaryButton>
        </form>
      )}

      {step === "done" && (
        <div className="space-y-4 text-center">
          <p className="text-sm text-[#D4D4D8]">{feedback}</p>
          {onClose ? (
            <PrimaryButton type="button" onClick={onClose} className="w-full">
              Return to Sign In
            </PrimaryButton>
          ) : (
            <Link
              href="/login"
              className="inline-flex w-full items-center justify-center rounded-lg bg-[#DC2626] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#EF4444]"
            >
              Sign In With New Password
            </Link>
          )}
        </div>
      )}

      {feedback && step !== "done" && (
        <p className="mt-3 text-xs text-[#D4D4D8]">{feedback}</p>
      )}
      {error && (
        <div className="mt-3 space-y-2">
          <p className="text-xs text-[#EF4444]">{error}</p>
          {smsUnavailable && channel === "sms" && (
            <SecondaryButton
              type="button"
              onClick={() => {
                setChannel("email");
                setSmsUnavailable(false);
                setError(null);
              }}
              className="w-full py-1.5 text-xs"
            >
              Switch to Email Reset
            </SecondaryButton>
          )}
        </div>
      )}
    </CrimsonCard>
  );
}
