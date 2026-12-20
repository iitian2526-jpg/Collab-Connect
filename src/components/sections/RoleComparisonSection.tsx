"use client";

import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  AudioLines,
  Camera,
  CheckCircle2,
  Clock,
  Film,
  Handshake,
  Megaphone,
  Palette,
  Scissors,
  Sparkles,
  TrendingUp,
  Users,
} from "lucide-react";
import { FilterTabs } from "@/components/motion/FilterTabs";
import { ComparisonRole } from "@/components/three/SpiderSceneCanvas";
import { useSpiderStage } from "@/components/three/SpiderStageContext";
import { ConnectButton } from "@/components/ui/ConnectButton";
import { PrimaryMotionLink, SilverBadge } from "@/components/ui/Primitives";

const ROLE_TABS = [
  { value: "editors", label: "Editors (Edit-Only)" },
  { value: "creators", label: "Content Creators (Influence + Edit)" },
];

const EDITOR_HIGHLIGHTS = [
  { icon: Film, text: "Timeline pacing & narrative rhythm" },
  { icon: Palette, text: "Color grading & look consistency" },
  { icon: AudioLines, text: "Sound design, SFX & voice clarity" },
  { icon: Scissors, text: "Frame-accurate cuts & retention transitions" },
  { icon: CheckCircle2, text: "Structured frame-by-frame revisions" },
  { icon: Clock, text: "Fast turnaround without audience-reach requirements" },
];

const CREATOR_HIGHLIGHTS = [
  { icon: Users, text: "Built-in audience trust & community loyalty" },
  { icon: Sparkles, text: "Scroll-stopping opening hooks" },
  { icon: Camera, text: "Confident on-camera presence & delivery" },
  { icon: Megaphone, text: "Multi-platform organic distribution" },
  { icon: Handshake, text: "Direct brand deals & sponsorship packaging" },
  { icon: TrendingUp, text: "End-to-end storytelling from concept to publish" },
];

export function RoleComparisonSection() {
  const { activeRole, setActiveRole } = useSpiderStage();

  return (
    <section className="relative z-10 overflow-hidden rounded-2xl border border-white/15 bg-[#050505]/30 px-5 py-12 backdrop-blur-[2px] shadow-[0_0_25px_rgba(220,38,38,0.18)] sm:px-10 sm:py-16">
      <div className="relative z-10 space-y-10">
        {/* Section Header & Interactive Role Focus Switch */}
        <div className="flex flex-col items-center text-center">
          <SilverBadge className="mb-3 border-white/20 bg-[#0F0F12]/85 backdrop-blur-md">
            3D Role Architecture • Craft vs. Influence
          </SilverBadge>
          <h2 className="cc-silver-text text-3xl font-extrabold tracking-tight sm:text-4xl">
            Two Distinct Creator Paths, One Marketplace
          </h2>
          <p className="mt-3 max-w-2xl text-sm text-[#A1A1AA]">
            Select a role below to shift the 3D silk spider and rim lighting while
            comparing pure post-production craft against full-stack creator influence.
          </p>

          <div className="mt-6">
            <FilterTabs
              options={ROLE_TABS}
              value={activeRole}
              layoutId="role-comparison-pill"
              onChange={(val) => setActiveRole(val as ComparisonRole)}
            />
          </div>
        </div>

        {/* Comparison Cards Grid */}
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Card 1: Editors (Edit-Only) */}
          <motion.div
            onMouseEnter={() => setActiveRole("editors")}
            onClick={() => setActiveRole("editors")}
            whileHover={{ scale: 1.02 }}
            transition={{ type: "spring", stiffness: 360, damping: 24 }}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") setActiveRole("editors");
            }}
            className={`cursor-pointer rounded-2xl border p-6 backdrop-blur-md transition-colors sm:p-7 ${
              activeRole === "editors"
                ? "border-white/40 bg-[#0F0F12]/85 shadow-[0_0_28px_rgba(212,212,216,0.16),0_0_25px_rgba(220,38,38,0.2)]"
                : "border-white/15 bg-[#0F0F12]/70 opacity-85 hover:opacity-100"
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-[#18181D] px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#E4E4E7]">
                <Scissors className="h-3.5 w-3.5 text-[#D4D4D8]" />
                Craft-Only • Edit-Only
              </span>
              <span className="text-xs font-medium text-[#A1A1AA]">
                No Personal Reach Needed
              </span>
            </div>

            <h3 className="mt-4 text-2xl font-bold text-white">
              Editors{" "}
              <span className="text-sm font-normal text-[#D4D4D8]">
                (Post-Production Specialists)
              </span>
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-[#A1A1AA]">
              Built for video editors, colorists, and sound designers hired purely for
              technical polish, pacing, and reliable delivery—without needing an
              influencer following.
            </p>

            <ul className="mt-5 grid gap-2.5 sm:grid-cols-2">
              {EDITOR_HIGHLIGHTS.map((item) => {
                const Icon = item.icon;
                return (
                  <li
                    key={item.text}
                    className="flex items-start gap-2 rounded-lg border border-white/10 bg-[#050505]/65 px-3 py-2 text-xs text-[#E4E4E7]"
                  >
                    <Icon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#D4D4D8]" />
                    <span>{item.text}</span>
                  </li>
                );
              })}
            </ul>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
              <Link
                href="/campaigns"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#D4D4D8] hover:text-white"
              >
                Explore Editing Briefs
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <ConnectButton
                idleLabel="Hire / Connect Editor"
                connectedLabel="Connected ✓"
              />
            </div>
          </motion.div>

          {/* Card 2: Content Creators (Influence + Edit) */}
          <motion.div
            onMouseEnter={() => setActiveRole("creators")}
            onClick={() => setActiveRole("creators")}
            whileHover={{ scale: 1.02 }}
            transition={{ type: "spring", stiffness: 360, damping: 24 }}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") setActiveRole("creators");
            }}
            className={`cursor-pointer rounded-2xl border p-6 backdrop-blur-md transition-colors sm:p-7 ${
              activeRole === "creators"
                ? "border-[#EF4444]/65 bg-[#0F0F12]/85 shadow-[0_0_28px_rgba(220,38,38,0.28)]"
                : "border-white/15 bg-[#0F0F12]/70 opacity-85 hover:opacity-100"
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#EF4444]/55 bg-[#991B1B]/35 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-white">
                <Sparkles className="h-3.5 w-3.5 text-[#EF4444]" />
                Influence + Edit • Full-Stack
              </span>
              <span className="text-xs font-medium text-[#EF4444]">
                Audience + Production
              </span>
            </div>

            <h3 className="mt-4 text-2xl font-bold text-white">
              Content Creators{" "}
              <span className="text-sm font-normal text-[#A1A1AA]">
                (On-Camera &amp; Distribution)
              </span>
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-[#A1A1AA]">
              Built for creators combining editing craft with authentic audience trust,
              regional language reach, sponsored integrations, and full-funnel
              storytelling.
            </p>

            <ul className="mt-5 grid gap-2.5 sm:grid-cols-2">
              {CREATOR_HIGHLIGHTS.map((item) => {
                const Icon = item.icon;
                return (
                  <li
                    key={item.text}
                    className="flex items-start gap-2 rounded-lg border border-[#EF4444]/20 bg-[#050505]/65 px-3 py-2 text-xs text-white/90"
                  >
                    <Icon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#EF4444]" />
                    <span>{item.text}</span>
                  </li>
                );
              })}
            </ul>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
              <Link
                href="/ai-finder"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#EF4444] hover:underline"
              >
                Match Creators via AI
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <ConnectButton
                idleLabel="Collaborate"
                connectedLabel="Connected ✓"
              />
            </div>
          </motion.div>
        </div>

        {/* CTA & Workflow Steps Band (3D spider tucks beside on scroll) */}
        <div className="rounded-2xl border border-white/15 bg-[#0F0F12]/80 p-6 backdrop-blur-md lg:mr-36">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            <div className="space-y-3">
              <SilverBadge>How CollabConnect Works</SilverBadge>
              <h3 className="text-xl font-bold text-white">
                From Brief to Approved Deliverable in 3 Controlled Steps
              </h3>
              <div className="grid gap-3 pt-1 sm:grid-cols-3 text-xs">
                <div className="rounded-lg border border-white/10 bg-[#050505]/70 p-3">
                  <p className="font-semibold text-[#EF4444]">01. Select Focus</p>
                  <p className="mt-1 text-[#A1A1AA]">
                    Choose Edit-Only specialists or Influence + Edit creators.
                  </p>
                </div>
                <div className="rounded-lg border border-white/10 bg-[#050505]/70 p-3">
                  <p className="font-semibold text-[#D4D4D8]">02. Explainable AI Match</p>
                  <p className="mt-1 text-[#A1A1AA]">
                    Filter real profiles by budget, language, and verified metrics.
                  </p>
                </div>
                <div className="rounded-lg border border-white/10 bg-[#050505]/70 p-3">
                  <p className="font-semibold text-white">03. Human-Approved Collab</p>
                  <p className="mt-1 text-[#A1A1AA]">
                    Manage checklists, revisions, and offers with full control.
                  </p>
                </div>
              </div>
            </div>

            <div className="flex shrink-0 flex-wrap gap-3">
              <PrimaryMotionLink href="/ai-finder" className="px-5 py-3 text-xs">
                Start AI Matching
                <ArrowRight className="h-4 w-4" />
              </PrimaryMotionLink>
              <Link
                href="/ai-profile"
                className="cc-sheen-btn inline-flex items-center gap-2 rounded-lg border border-white/15 bg-[#050505] px-5 py-3 text-xs font-semibold text-white hover:border-[#EF4444]/60"
              >
                Build Creator Profile
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
