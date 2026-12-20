import Link from "next/link";
import {
  ArrowRight,
  Compass,
  FileCheck2,
  MessageSquareText,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { HeroWebNetwork } from "@/components/motion/HeroWebNetwork";
import { StaggerItem, StaggerSection } from "@/components/motion/MotionSections";
import { RoleComparisonSection } from "@/components/sections/RoleComparisonSection";
import {
  AIGeneratedBadge,
  CrimsonCard,
  PrimaryMotionLink,
  SilverBadge,
} from "@/components/ui/Primitives";
import { ThemeEmblem } from "@/components/ui/ThemeEmblem";
import { getStore } from "@/lib/data/store";

export default function HomePage() {
  const store = getStore();
  const creatorCount = store.creators.length;
  const campaignCount = store.campaigns.filter((c) => c.status === "published").length;

  return (
    <div className="space-y-12">
      {/* Hero Section with Interactive SVG Spider-Web Mesh & Cursor Reaction */}
      <section className="relative overflow-hidden rounded-2xl border border-white/15 bg-[#050505]/45 px-6 py-14 backdrop-blur-[2px] shadow-[0_0_25px_rgba(220,38,38,0.22)] sm:px-12 sm:py-20">
        <HeroWebNetwork />
        <div className="pointer-events-none relative z-10 mx-auto flex max-w-4xl flex-col items-center text-center">
          <div className="mb-5 flex items-center gap-3">
            <ThemeEmblem size={58} />
          </div>
          <SilverBadge className="mb-4">
            <Sparkles className="h-3 w-3 text-[#EF4444]" />
            Responsible AI Marketplace
          </SilverBadge>
          <h1 className="cc-silver-text text-4xl font-extrabold tracking-tight sm:text-6xl">
            Precision Creator &amp; Brand Collaborations
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-[#A1A1AA] sm:text-base">
            Discover verified creators in natural language, generate editable campaign
            briefs and proposals, and manage collaborations with explainable,
            privacy-first AI — where humans always stay in control.
          </p>

          <div className="pointer-events-auto mt-8 flex flex-wrap items-center justify-center gap-4">
            <PrimaryMotionLink href="/ai-finder" className="px-6 py-3">
              <Sparkles className="h-4 w-4" />
              Launch AI Creator Finder
              <ArrowRight className="h-4 w-4" />
            </PrimaryMotionLink>
            <Link
              href="/ai-profile"
              className="cc-sheen-btn inline-flex items-center gap-2 rounded-lg border border-white/15 bg-[#0F0F12] px-6 py-3 text-sm font-semibold text-white transition hover:border-[#EF4444]/65 hover:bg-[#190C10]"
            >
              Build Creator Profile with AI
            </Link>
            <Link
              href="/campaigns"
              className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-[#0A0A0C] px-5 py-3 text-sm font-medium text-[#D4D4D8] transition hover:border-white/35 hover:text-white"
            >
              Browse Campaigns ({campaignCount})
            </Link>
          </div>

          <div className="mt-10 grid w-full max-w-2xl grid-cols-3 gap-4 border-t border-white/15 pt-6 text-center">
            <div>
              <p className="text-2xl font-bold text-white">{creatorCount}</p>
              <p className="text-xs text-[#A1A1AA]">Real Creator Profiles</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-white">{campaignCount}</p>
              <p className="text-xs text-[#A1A1AA]">Active Campaigns</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-[#EF4444]">100%</p>
              <p className="text-xs text-[#A1A1AA]">Human-Approved Publishing</p>
            </div>
          </div>
        </div>
      </section>

      {/* Layered 3D Spider Scroll & Pointer Role Comparison Section */}
      <RoleComparisonSection />

      {/* Capabilities Grid with Stagger Entrance & Spring Hover Elevation */}
      <StaggerSection className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        <StaggerItem>
          <CrimsonCard className="h-full">
            <div className="mb-3 flex items-center justify-between">
              <Users className="h-5 w-5 text-[#EF4444]" />
              <AIGeneratedBadge label="Explainable Match" />
            </div>
            <h2 className="text-lg font-semibold text-white">AI Creator Discovery</h2>
            <p className="mt-2 text-sm text-[#A1A1AA]">
              Describe your niche, Maharashtra/city reach, Hindi/Marathi language, platform,
              and budget. Refine conversationally with transparent weighted match scores.
            </p>
            <Link
              href="/ai-finder"
              className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#EF4444] hover:underline"
            >
              Try AI Creator Finder <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </CrimsonCard>
        </StaggerItem>

        <StaggerItem>
          <CrimsonCard className="h-full">
            <div className="mb-3 flex items-center justify-between">
              <FileCheck2 className="h-5 w-5 text-[#D4D4D8]" />
              <SilverBadge>Creator Approved</SilverBadge>
            </div>
            <h2 className="text-lg font-semibold text-white">AI Profile Builder</h2>
            <p className="mt-2 text-sm text-[#A1A1AA]">
              Turn short answers into an editable bio, services, pitch, and completion
              checklist — without fabricating stats or auto-publishing.
            </p>
            <Link
              href="/ai-profile"
              className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#EF4444] hover:underline"
            >
              Open Profile Assistant <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </CrimsonCard>
        </StaggerItem>

        <StaggerItem>
          <CrimsonCard className="h-full">
            <div className="mb-3 flex items-center justify-between">
              <Compass className="h-5 w-5 text-[#EF4444]" />
              <SilverBadge>Brand &amp; Creator</SilverBadge>
            </div>
            <h2 className="text-lg font-semibold text-white">Campaign &amp; Proposal AI</h2>
            <p className="mt-2 text-sm text-[#A1A1AA]">
              Brands convert rough ideas into structured briefs with real market budget
              guidance; creators craft grounded proposals highlighting real portfolio work.
            </p>
            <Link
              href="/campaigns"
              className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#EF4444] hover:underline"
            >
              Explore Campaign Marketplace <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </CrimsonCard>
        </StaggerItem>

        <StaggerItem>
          <CrimsonCard className="h-full">
            <div className="mb-3 flex items-center justify-between">
              <MessageSquareText className="h-5 w-5 text-[#D4D4D8]" />
              <SilverBadge>RLS Scoped</SilverBadge>
            </div>
            <h2 className="text-lg font-semibold text-white">Collaboration Assistant</h2>
            <p className="mt-2 text-sm text-[#A1A1AA]">
              Summarize authorized threads, organize deliverables, and unpack revision
              feedback inside active collaborations without auto-approvals or payments.
            </p>
            <Link
              href="/messages"
              className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#EF4444] hover:underline"
            >
              Open Collaboration Chat <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </CrimsonCard>
        </StaggerItem>

        <StaggerItem>
          <CrimsonCard className="h-full">
            <div className="mb-3 flex items-center justify-between">
              <ShieldCheck className="h-5 w-5 text-[#EF4444]" />
              <SilverBadge>Admin Governance</SilverBadge>
            </div>
            <h2 className="text-lg font-semibold text-white">Responsible Learning &amp; Controls</h2>
            <p className="mt-2 text-sm text-[#A1A1AA]">
              Configure matching weights, monitor request volume and costs, review
              inaccurate-recommendation reports, and respect user personalization opt-outs.
            </p>
            <Link
              href="/admin"
              className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#EF4444] hover:underline"
            >
              View Admin AI Dashboard <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </CrimsonCard>
        </StaggerItem>

        <StaggerItem>
          <CrimsonCard className="h-full">
            <div className="mb-3 flex items-center justify-between">
              <Users className="h-5 w-5 text-[#D4D4D8]" />
              <SilverBadge>Directory</SilverBadge>
            </div>
            <h2 className="text-lg font-semibold text-white">Creator Discovery &amp; Compare</h2>
            <p className="mt-2 text-sm text-[#A1A1AA]">
              Browse and compare verified creators side-by-side with zero-dependency
              standard search fallback always available.
            </p>
            <Link
              href="/creators"
              className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#EF4444] hover:underline"
            >
              Compare Creators <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </CrimsonCard>
        </StaggerItem>
      </StaggerSection>
    </div>
  );
}
