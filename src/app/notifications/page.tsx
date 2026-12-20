"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Bell, CheckCheck } from "lucide-react";
import { CrimsonCard, SecondaryButton, SilverBadge } from "@/components/ui/Primitives";
import { NotificationRecord } from "@/types/collabconnect";

export default function NotificationsPage() {
  const [items, setItems] = useState<NotificationRecord[]>([]);
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    try {
      const res = await fetch("/api/notifications");
      const data = await res.json();
      setItems(data.notifications ?? []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function markAllRead() {
    await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
    await load();
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <SilverBadge className="mb-2">Alerts</SilverBadge>
          <h1 className="cc-silver-text text-3xl font-bold">Notifications</h1>
        </div>
        <SecondaryButton onClick={markAllRead}>
          <CheckCheck className="h-4 w-4 text-[#E62429]" />
          Mark All Read
        </SecondaryButton>
      </div>

      <CrimsonCard interactive={false}>
        {loading ? (
          <div className="space-y-3">
            <div className="cc-skeleton h-14 w-full rounded-lg" />
            <div className="cc-skeleton h-14 w-full rounded-lg" />
          </div>
        ) : items.length === 0 ? (
          <p className="text-sm text-[#A5A5A5]">No notifications yet.</p>
        ) : (
          <div className="space-y-3">
            {items.map((n) => (
              <Link
                key={n.id}
                href={n.href || "/messages"}
                className={`flex items-start justify-between gap-4 rounded-lg border p-3.5 transition ${
                  n.readAt
                    ? "border-[#C8102E]/15 bg-[#111111]/70 opacity-75"
                    : "border-[#E62429]/50 bg-[#171717]"
                }`}
              >
                <div className="flex items-start gap-3">
                  <Bell className="mt-0.5 h-4 w-4 text-[#E62429]" />
                  <div>
                    <p className="text-sm font-semibold text-white">{n.title}</p>
                    <p className="mt-0.5 text-xs text-[#A5A5A5]">{n.body}</p>
                  </div>
                </div>
                {!n.readAt && (
                  <span className="rounded-full bg-[#E62429] px-2 py-0.5 text-[10px] font-bold text-white">
                    NEW
                  </span>
                )}
              </Link>
            ))}
          </div>
        )}
      </CrimsonCard>
    </div>
  );
}
