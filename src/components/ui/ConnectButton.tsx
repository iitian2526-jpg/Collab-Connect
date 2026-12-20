"use client";

import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Link2 } from "lucide-react";

interface ConnectButtonProps {
  idleLabel?: string;
  connectedLabel?: string;
  initialConnected?: boolean;
  onToggle?: () => Promise<void> | void;
  className?: string;
}

/**
 * Primary Connect / Collaborate CTA with snappy scale(0.96) press,
 * sweeping silver sheen on hover, and smooth morphing into Connected ✓.
 */
export function ConnectButton({
  idleLabel = "Connect",
  connectedLabel = "Connected ✓",
  initialConnected = false,
  onToggle,
  className = "",
}: ConnectButtonProps) {
  const [connected, setConnected] = useState(initialConnected);
  const [busy, setBusy] = useState(false);

  async function handleClick() {
    if (busy) return;
    setBusy(true);
    try {
      await onToggle?.();
      setConnected((prev) => !prev);
    } finally {
      setBusy(false);
    }
  }

  return (
    <motion.button
      type="button"
      layout
      disabled={busy}
      onClick={handleClick}
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.96 }}
      transition={{ type: "spring", stiffness: 520, damping: 28 }}
      className={`cc-sheen-btn inline-flex items-center justify-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors disabled:opacity-60 ${
        connected
          ? "border border-white/30 bg-[#0F0F12] text-white shadow-[0_0_20px_rgba(220,38,38,0.22)]"
          : "border border-[#EF4444]/65 bg-gradient-to-b from-[#EF4444] via-[#DC2626] to-[#991B1B] text-white shadow-[0_0_25px_rgba(220,38,38,0.25)]"
      } ${className}`}
    >
      <AnimatePresence mode="wait" initial={false}>
        {connected ? (
          <motion.span
            key="connected"
            initial={{ opacity: 0, y: 6, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.92 }}
            transition={{ duration: 0.18 }}
            className="inline-flex items-center gap-1.5 text-[#E4E4E7]"
          >
            <Check className="h-3.5 w-3.5 text-[#EF4444]" />
            {connectedLabel}
          </motion.span>
        ) : (
          <motion.span
            key="idle"
            initial={{ opacity: 0, y: 6, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.92 }}
            transition={{ duration: 0.18 }}
            className="inline-flex items-center gap-1.5"
          >
            <Link2 className="h-3.5 w-3.5" />
            {idleLabel}
          </motion.span>
        )}
      </AnimatePresence>
    </motion.button>
  );
}
