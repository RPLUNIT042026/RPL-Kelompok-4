"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Bell, CheckCheck } from "lucide-react";
import { fmtDatetime } from "@/lib/domain/dates";
import type { NotificationItem } from "@/lib/domain/types";

export function NotificationsClient({ items }: { items: NotificationItem[] }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function markAllRead() {
    setLoading(true);
    try {
      await fetch("/api/notifications/read-all", { method: "POST" });
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  async function openNotification(id: number) {
    const res = await fetch(`/api/notifications/${id}/read`, { method: "POST" });
    const data = await res.json().catch(() => ({}));
    router.push(data.url || "/notifikasi");
    router.refresh();
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <button
          type="button"
          onClick={markAllRead}
          disabled={loading}
          className="btn btn-secondary"
        >
          <CheckCheck className="h-4 w-4" aria-hidden="true" />
          Tandai semua dibaca
        </button>
      </div>

      <div className="space-y-2">
        {items.map((n) => (
          <button
            key={n.id}
            type="button"
            onClick={() => openNotification(n.id)}
            className={`card flex w-full items-start gap-4 p-4 text-left transition hover:bg-mist/50 ${
              !n.is_read ? "border-l-4 border-l-pine bg-white" : "opacity-85"
            }`}
          >
            <Bell className="mt-1 h-5 w-5 shrink-0 text-pine" aria-hidden="true" />
            <div className="flex-1">
              <div className="flex flex-wrap items-center gap-2">
                {!n.is_read && (
                  <span className="tag border-pine bg-sand text-xs font-bold">Baru</span>
                )}
                <span className="muted text-xs">{fmtDatetime(n.created_at)}</span>
              </div>
              <p className="mt-1 font-medium text-pine">{n.message}</p>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
