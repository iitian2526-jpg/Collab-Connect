"use client";

import React from "react";
import Link from "next/link";
import { motion, type HTMLMotionProps } from "framer-motion";
import { Sparkles, ShieldCheck } from "lucide-react";

export function CrimsonCard({
  children,
  className = "",
  interactive = true,
}: {
  children: React.ReactNode;
  className?: string;
  interactive?: boolean;
}) {
  if (!interactive) {
    return (
      <div className={`cc-card rounded-xl p-5 ${className}`}>{children}</div>
    );
  }

  return (
    <motion.div
      whileHover={{ scale: 1.02 }}
      transition={{ type: "spring", stiffness: 360, damping: 24 }}
      className={`cc-card rounded-xl p-5 will-change-transform ${className}`}
    >
      {children}
    </motion.div>
  );
}

type MotionButtonProps = Omit<HTMLMotionProps<"button">, "ref">;

export function PrimaryButton({
  children,
  className = "",
  ...props
}: MotionButtonProps) {
  return (
    <motion.button
      whileHover={{ scale: 1.01 }}
      whileTap={{ scale: 0.96 }}
      transition={{ type: "spring", stiffness: 500, damping: 28 }}
      {...props}
      className={`cc-sheen-btn inline-flex items-center justify-center gap-2 rounded-lg border border-[#EF4444]/60 bg-gradient-to-b from-[#EF4444] via-[#DC2626] to-[#991B1B] px-4 py-2.5 text-sm font-semibold text-white shadow-[0_0_25px_rgba(220,38,38,0.25)] transition hover:brightness-110 hover:shadow-[0_0_30px_rgba(239,68,68,0.45)] disabled:cursor-not-allowed disabled:opacity-50 ${className}`}
    >
      {children}
    </motion.button>
  );
}

export function SecondaryButton({
  children,
  className = "",
  ...props
}: MotionButtonProps) {
  return (
    <motion.button
      whileHover={{ scale: 1.01 }}
      whileTap={{ scale: 0.96 }}
      transition={{ type: "spring", stiffness: 500, damping: 28 }}
      {...props}
      className={`cc-sheen-btn inline-flex items-center justify-center gap-2 rounded-lg border border-white/15 bg-[#0F0F12] px-4 py-2.5 text-sm font-medium text-white transition hover:border-[#EF4444]/65 hover:bg-[#190C10] hover:shadow-[0_0_22px_rgba(220,38,38,0.24)] disabled:cursor-not-allowed disabled:opacity-50 ${className}`}
    >
      {children}
    </motion.button>
  );
}

export function PrimaryMotionLink({
  href,
  children,
  className = "",
}: {
  href: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.96 }}
      transition={{ type: "spring", stiffness: 480, damping: 26 }}
      className="inline-flex"
    >
      <Link
        href={href}
        className={`cc-sheen-btn inline-flex items-center justify-center gap-2 rounded-lg border border-[#EF4444]/60 bg-gradient-to-b from-[#EF4444] via-[#DC2626] to-[#991B1B] px-5 py-2.5 text-sm font-semibold text-white shadow-[0_0_25px_rgba(220,38,38,0.28)] transition hover:brightness-110 ${className}`}
      >
        {children}
      </Link>
    </motion.div>
  );
}

export function SilverBadge({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border border-white/15 bg-[#0F0F12]/90 px-2.5 py-0.5 text-xs font-medium text-[#D4D4D8] ${className}`}
    >
      {children}
    </span>
  );
}

export function AIGeneratedBadge({ label = "AI-Generated" }: { label?: string }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-[#EF4444]/50 bg-[#991B1B]/35 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-white shadow-[0_0_14px_rgba(220,38,38,0.2)]">
      <Sparkles className="h-3 w-3 text-[#EF4444]" />
      {label}
    </span>
  );
}

export function VerifiedDataBadge({ label = "Verified" }: { label?: string }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-white/25 bg-[#0F0F12] px-2.5 py-0.5 text-[11px] font-medium text-[#E4E4E7]">
      <ShieldCheck className="h-3 w-3 text-[#D4D4D8]" />
      {label}
    </span>
  );
}
