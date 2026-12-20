"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Lock, ShieldCheck, UserCheck } from "lucide-react";
import { ForgotPasswordFlow } from "@/components/auth/ForgotPasswordFlow";
import {
  CrimsonCard,
  PrimaryButton,
  SecondaryButton,
} from "@/components/ui/Primitives";
import { ThemeEmblem } from "@/components/ui/ThemeEmblem";

const DEMO_ACCOUNTS = [
  {
    id: "brand-1",
    label: "VoltEdge Consumer Tech (Brand)",
    redirect: "/dashboard/brand",
  },
  {
    id: "creator-1",
    label: "Rohan Kulkarni — Pune Tech Creator",
    redirect: "/dashboard/creator",
  },
  {
    id: "creator-3",
    label: "Vikram Joshi — Pune Budget Tech Creator",
    redirect: "/dashboard/creator",
  },
  { id: "admin-1", label: "CollabConnect Platform Admin", redirect: "/admin" },
];

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [selectedDemo, setSelectedDemo] = useState("brand-1");
  const [demoMode, setDemoMode] = useState(false);
  const [forgotModalOpen, setForgotModalOpen] = useState(false);
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch("/api/auth/session")
      .then((r) => r.json())
      .then((d) => setDemoMode(Boolean(d.demoMode)))
      .catch(() => setDemoMode(false));
  }, []);

  async function handleEmailLogin(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;
    setLoading(true);
    setStatus("");

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setStatus(data.error ?? "Invalid email or password.");
        return;
      }

      const role = data.user?.role;
      const target =
        role === "creator"
          ? "/dashboard/creator"
          : role === "admin"
            ? "/admin"
            : "/dashboard/brand";
      router.push(target);
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  async function handleDemoLogin(userId: string, redirectTo: string) {
    if (loading) return;
    setLoading(true);
    setStatus("");
    try {
      const res = await fetch("/api/auth/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId }),
      });
      if (res.ok) {
        router.push(redirectTo);
        router.refresh();
      } else {
        const err = await res.json().catch(() => ({}));
        setStatus(err.error ?? "Could not switch account.");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md pt-28 pb-8 sm:pt-36">
      <CrimsonCard interactive={false} className="bg-[#0F0F12]/78 p-6 backdrop-blur-md sm:p-8">
        <div className="mb-6 flex flex-col items-center text-center">
          <ThemeEmblem size={48} className="mb-3" />
          <h1 className="cc-silver-text text-2xl font-bold">
            Sign In to CollabConnect
          </h1>
          <p className="mt-1 text-xs text-[#A1A1AA]">
            Secured via server-managed HttpOnly cookies
          </p>
        </div>

        <form onSubmit={handleEmailLogin} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-[#D4D4D8]">
              Email
            </label>
            <input
              required
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-lg border border-white/15 bg-[#050505] px-3 py-2 text-sm text-white placeholder-[#A1A1AA]/60 focus:border-[#EF4444] focus:outline-none"
            />
          </div>
          <div>
            <div className="mb-1 flex items-center justify-between">
              <label className="block text-xs font-medium text-[#D4D4D8]">
                Password
              </label>
              <button
                type="button"
                onClick={() => setForgotModalOpen(true)}
                className="text-xs font-medium text-[#EF4444] hover:underline"
              >
                Forgot password?
              </button>
            </div>
            <input
              required
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-lg border border-white/15 bg-[#050505] px-3 py-2 text-sm text-white placeholder-[#A1A1AA]/60 focus:border-[#EF4444] focus:outline-none"
            />
          </div>

          <PrimaryButton type="submit" disabled={loading} className="w-full">
            <Lock className="h-4 w-4" />
            {loading ? "Signing in..." : "Sign In"}
          </PrimaryButton>
        </form>

        <div className="mt-3 text-center">
          <Link
            href="/forgot-password"
            className="text-xs text-[#A1A1AA] hover:text-white"
          >
            Recover via Email or Mobile OTP →
          </Link>
        </div>

        {demoMode && (
          <div className="my-6 border-t border-white/15 pt-5">
            <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#D4D4D8]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#EF4444]" />
              Quick Role Switch (Local Demo Mode)
            </p>
            <select
              value={selectedDemo}
              onChange={(e) => setSelectedDemo(e.target.value)}
              className="mb-3 w-full rounded-lg border border-white/15 bg-[#050505] px-3 py-2 text-xs text-white"
            >
              {DEMO_ACCOUNTS.map((acct) => (
                <option key={acct.id} value={acct.id}>
                  {acct.label}
                </option>
              ))}
            </select>
            <SecondaryButton
              type="button"
              disabled={loading}
              onClick={() => {
                const acct =
                  DEMO_ACCOUNTS.find((a) => a.id === selectedDemo) ??
                  DEMO_ACCOUNTS[0];
                handleDemoLogin(acct.id, acct.redirect);
              }}
              className="w-full"
            >
              <UserCheck className="h-4 w-4 text-[#EF4444]" />
              Continue as Selected Persona
            </SecondaryButton>
          </div>
        )}

        {status && (
          <p className="mt-3 text-center text-xs text-[#EF4444]">{status}</p>
        )}

        <p className="mt-4 text-center text-xs text-[#A1A1AA]">
          New to CollabConnect?{" "}
          <Link
            href="/signup"
            className="font-semibold text-[#EF4444] hover:underline"
          >
            Create an account
          </Link>
        </p>
      </CrimsonCard>

      {/* z-50 Auth Recovery Modal */}
      {forgotModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Password Recovery"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-md">
            <ForgotPasswordFlow onClose={() => setForgotModalOpen(false)} />
          </div>
        </div>
      )}
    </div>
  );
}
