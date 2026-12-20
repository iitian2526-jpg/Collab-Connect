"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  Bell,
  Briefcase,
  Compass,
  LayoutDashboard,
  LogIn,
  Menu,
  MessageSquare,
  Shield,
  Sparkles,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import { ThemeEmblem } from "@/components/ui/ThemeEmblem";
import { UserProfile } from "@/types/collabconnect";

interface NavbarProps {
  currentUser: UserProfile | null;
  unreadNotifications: number;
  demoMode: boolean;
}

export function Navbar({
  currentUser,
  unreadNotifications,
  demoMode,
}: NavbarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [switching, setSwitching] = useState(false);

  const navItems = [
    { href: "/creators", label: "Creators", icon: Users },
    { href: "/ai-finder", label: "AI Finder", icon: Sparkles },
    { href: "/campaigns", label: "Campaigns", icon: Compass },
    { href: "/ai-profile", label: "AI Profile", icon: UserCheck },
    { href: "/applications", label: "Offers", icon: Briefcase },
    { href: "/messages", label: "Messages", icon: MessageSquare },
    { href: "/pricing", label: "Pricing", icon: Shield },
  ];

  const dashboardHref =
    currentUser?.role === "creator"
      ? "/dashboard/creator"
      : currentUser?.role === "admin"
        ? "/admin"
        : "/dashboard/brand";

  async function switchDemoRole(userId: string) {
    setSwitching(true);
    try {
      await fetch("/api/auth/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId }),
      });
      router.refresh();
    } finally {
      setSwitching(false);
    }
  }

  return (
    <header className="sticky top-0 z-40 border-b border-white/15 bg-[#050505]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5">
          <ThemeEmblem size={34} />
          <div>
            <span className="cc-silver-text text-lg font-bold tracking-tight">
              Collab<span className="text-[#EF4444]">Connect</span>
            </span>
            <p className="hidden text-[10px] uppercase tracking-[0.2em] text-[#A1A1AA] sm:block">
              Creator &amp; Brand Network
            </p>
          </div>
        </Link>

        {/* Desktop Nav with Framer Motion sliding crimson pill & underline */}
        <nav className="hidden items-center gap-1 lg:flex">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active =
              pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`relative flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
                  active ? "text-white" : "text-[#A1A1AA] hover:text-white"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="nav-active-pill"
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-lg border border-[#EF4444]/55 bg-[#991B1B]/35 shadow-[0_0_20px_rgba(220,38,38,0.25)]"
                  >
                    <span className="absolute bottom-0 left-2 right-2 h-[2px] rounded-full bg-[#EF4444]" />
                  </motion.span>
                )}
                <Icon
                  className={`relative z-10 h-3.5 w-3.5 ${
                    active ? "text-[#EF4444]" : "text-[#D4D4D8]"
                  }`}
                />
                <span className="relative z-10">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Right Controls */}
        <div className="flex items-center gap-2">
          <Link
            href={dashboardHref}
            className="hidden items-center gap-1.5 rounded-lg border border-[#BFC3C7]/25 bg-[#111111] px-3 py-1.5 text-xs font-medium text-[#BFC3C7] transition hover:border-[#E62429]/60 hover:text-white sm:inline-flex"
          >
            <LayoutDashboard className="h-3.5 w-3.5 text-[#E62429]" />
            Dashboard
          </Link>

          {currentUser?.role === "admin" && (
            <Link
              href="/admin"
              className="hidden items-center gap-1 rounded-lg border border-[#E62429]/45 bg-[#171717] px-2.5 py-1.5 text-xs font-semibold text-white sm:inline-flex"
            >
              <Shield className="h-3.5 w-3.5 text-[#E62429]" />
              Admin
            </Link>
          )}

          <Link
            href="/notifications"
            className="relative rounded-lg border border-[#C8102E]/30 bg-[#111111] p-2 text-[#BFC3C7] transition hover:border-[#E62429] hover:text-white"
            aria-label="Notifications"
          >
            <Bell className="h-4 w-4" />
            {unreadNotifications > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#E62429] text-[10px] font-bold text-white">
                {unreadNotifications}
              </span>
            )}
          </Link>

          {/* Demo Role Switcher shown ONLY in local/explicit demo mode */}
          {demoMode && (
            <select
              aria-label="Active demo persona"
              disabled={switching}
              value={currentUser?.id ?? "brand-1"}
              onChange={(e) => switchDemoRole(e.target.value)}
              className="hidden rounded-lg border border-[#C8102E]/35 bg-[#111111] px-2.5 py-1.5 text-xs text-white focus:border-[#E62429] focus:outline-none md:block"
            >
              <option value="brand-1">Brand: VoltEdge (Aarav)</option>
              <option value="creator-1">Creator: Rohan Kulkarni</option>
              <option value="creator-3">Creator: Vikram Joshi</option>
              <option value="admin-1">Admin: CollabConnect</option>
            </select>
          )}

          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#C8102E] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#E62429]"
          >
            <LogIn className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{currentUser ? "Account" : "Login"}</span>
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="rounded-lg border border-[#C8102E]/30 bg-[#111111] p-2 text-white lg:hidden"
            aria-label="Toggle Menu"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Nav */}
      {mobileOpen && (
        <div className="border-t border-[#C8102E]/25 bg-[#111111] px-4 py-3 lg:hidden">
          <div className="grid grid-cols-2 gap-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-2 rounded-lg border border-[#C8102E]/20 bg-[#171717] px-3 py-2 text-xs font-medium text-white"
                >
                  <Icon className="h-3.5 w-3.5 text-[#E62429]" />
                  {item.label}
                </Link>
              );
            })}
            <Link
              href={dashboardHref}
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-2 rounded-lg border border-[#BFC3C7]/25 bg-[#171717] px-3 py-2 text-xs font-medium text-[#BFC3C7]"
            >
              <LayoutDashboard className="h-3.5 w-3.5 text-[#E62429]" />
              Dashboard
            </Link>
            <Link
              href="/admin"
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-2 rounded-lg border border-[#BFC3C7]/25 bg-[#171717] px-3 py-2 text-xs font-medium text-[#BFC3C7]"
            >
              <Shield className="h-3.5 w-3.5 text-[#E62429]" />
              Admin
            </Link>
          </div>
          {demoMode && (
            <div className="mt-3">
              <select
                aria-label="Mobile active demo persona"
                value={currentUser?.id ?? "brand-1"}
                onChange={(e) => {
                  switchDemoRole(e.target.value);
                  setMobileOpen(false);
                }}
                className="w-full rounded-lg border border-[#C8102E]/35 bg-[#080808] px-3 py-2 text-xs text-white"
              >
                <option value="brand-1">Brand: VoltEdge (Aarav)</option>
                <option value="creator-1">Creator: Rohan Kulkarni</option>
                <option value="creator-3">Creator: Vikram Joshi</option>
                <option value="admin-1">Admin: CollabConnect</option>
              </select>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
