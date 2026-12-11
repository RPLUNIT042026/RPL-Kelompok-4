"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AlertBanner } from "@/components/AlertBanner";
import type { Item, Profile } from "@/lib/domain/types";

export function AdminModerationClient({
  tab,
  users,
  items,
}: {
  tab: "akun" | "barang";
  users: Profile[];
  items: Item[];
}) {
  const router = useRouter();
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );
  const [loading, setLoading] = useState(false);

  async function toggleUser(userId: string) {
    setLoading(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/users/${userId}/toggle`, { method: "POST" });
      const data = await res.json();
      setFeedback({
        type: res.ok ? "success" : "error",
        text: data.message ?? data.error ?? "Gagal mengubah status akun.",
      });
      if (res.ok) router.refresh();
    } finally {
      setLoading(false);
    }
  }

  async function toggleItem(itemId: number) {
    setLoading(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/items/${itemId}/toggle`, { method: "POST" });
      const data = await res.json();
      setFeedback({
        type: res.ok ? "success" : "error",
        text: data.message ?? data.error ?? "Gagal mengubah status barang.",
      });
      if (res.ok) router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      {feedback && <AlertBanner variant={feedback.type} message={feedback.text} />}

      <div className="flex gap-2">
        <Link
          href="/admin-panel/moderasi?tab=akun"
          className="pill"
          aria-current={tab === "akun" ? "true" : undefined}
        >
          Akun Mahasiswa ({users.length})
        </Link>
        <Link
          href="/admin-panel/moderasi?tab=barang"
          className="pill"
          aria-current={tab === "barang" ? "true" : undefined}
        >
          Barang ({items.length})
        </Link>
      </div>

      {tab === "akun" ? (
        <div className="card divide-y divide-pine/15 p-4">
          {users.map((u) => (
            <div key={u.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div>
                <p className="font-semibold text-pine">
                  {u.full_name || u.username}{" "}
                  <span className="muted text-sm">({u.nim || u.email})</span>
                </p>
                <p className="muted text-sm">{u.email}</p>
              </div>
              <button
                type="button"
                disabled={loading}
                onClick={() => toggleUser(u.id)}
                className={`btn ${u.is_active ? "btn-warn" : "btn-primary"}`}
              >
                {u.is_active ? "Nonaktifkan" : "Aktifkan"}
              </button>
            </div>
          ))}
        </div>
      ) : (
        <div className="card divide-y divide-pine/15 p-4">
          {items.map((it) => (
            <div key={it.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div>
                <p className="font-semibold text-pine">
                  <Link href={`/barang/${it.id}`} className="hover:underline">
                    {it.title}
                  </Link>
                </p>
                <p className="muted text-sm">
                  Pemilik: {it.owner?.full_name || it.owner?.username} · Kategori:{" "}
                  {it.category?.name}
                </p>
              </div>
              <button
                type="button"
                disabled={loading}
                onClick={() => toggleItem(it.id)}
                className={`btn ${it.is_active ? "btn-warn" : "btn-primary"}`}
              >
                {it.is_active ? "Nonaktifkan" : "Aktifkan"}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
