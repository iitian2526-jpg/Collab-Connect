"use client";

import React from "react";
import { motion } from "framer-motion";

export interface FilterTabOption {
  value: string;
  label: string;
}

export function FilterTabs({
  options,
  value,
  onChange,
  layoutId = "cc-filter-pill",
}: {
  options: FilterTabOption[];
  value: string;
  onChange: (next: string) => void;
  layoutId?: string;
}) {
  return (
    <div className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-white/15 bg-[#0A0A0C] p-1">
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            className={`relative rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
              active ? "text-white" : "text-[#A1A1AA] hover:text-white"
            }`}
          >
            {active && (
              <motion.span
                layoutId={layoutId}
                transition={{ type: "spring", stiffness: 420, damping: 32 }}
                className="absolute inset-0 rounded-lg border border-[#EF4444]/60 bg-gradient-to-b from-[#DC2626]/90 to-[#991B1B]/90 shadow-[0_0_18px_rgba(220,38,38,0.35)]"
              />
            )}
            <span className="relative z-10">{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}
