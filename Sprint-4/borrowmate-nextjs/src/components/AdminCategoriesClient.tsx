"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { AlertBanner } from "@/components/AlertBanner";
import type { Category } from "@/lib/domain/types";

export function AdminCategoriesClient({ categories }: { categories: Category[] }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [editNames, setEditNames] = useState<Record<number, string>>(
    Object.fromEntries(categories.map((c) => [c.id, c.name]))
  );
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );
  const [loading, setLoading] = useState(false);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/admin/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, description }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: "error", text: data.errors?.name ?? data.error ?? "Gagal menambah." });
        return;
      }
      setName("");
      setDescription("");
      setFeedback({ type: "success", text: data.message });
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  async function handleUpdate(catId: number) {
    setLoading(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/categories/${catId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: editNames[catId] ?? "" }),
      });
      const data = await res.json();
      setFeedback({
        type: res.ok ? "success" : "error",
        text: data.message ?? data.error ?? "Gagal memperbarui.",
      });
      if (res.ok) router.refresh();
    } finally {
      setLoading(false);
    }
  }

  async function handleDelete(catId: number) {
    if (!window.confirm("Hapus kategori ini?")) return;
    setLoading(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/admin/categories/${catId}`, { method: "DELETE" });
      const data = await res.json();
      setFeedback({
        type: res.ok ? "success" : "error",
        text: data.message ?? data.error ?? "Gagal menghapus.",
      });
      if (res.ok) router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      {feedback && <AlertBanner variant={feedback.type} message={feedback.text} />}

      <form onSubmit={handleCreate} className="card space-y-4 p-6">
        <h2 className="section-title">Tambah Kategori</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="cat_name" className="field-label">
              Nama kategori
            </label>
            <input
              id="cat_name"
              type="text"
              className="field-input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>
          <div>
            <label htmlFor="cat_desc" className="field-label">
              Deskripsi (opsional)
            </label>
            <input
              id="cat_desc"
              type="text"
              className="field-input"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
        </div>
        <button type="submit" disabled={loading} className="btn btn-primary">
          Tambah kategori
        </button>
      </form>

      <div className="card space-y-3 p-6">
        <h2 className="section-title">Daftar Kategori</h2>
        {categories.map((cat) => (
          <div
            key={cat.id}
            className="flex flex-col justify-between gap-3 border-b border-pine/15 pb-3 last:border-0 last:pb-0 sm:flex-row sm:items-center"
          >
            <div className="flex flex-1 items-center gap-3">
              <input
                type="text"
                aria-label={`Nama kategori ${cat.name}`}
                className="field-input max-w-xs"
                value={editNames[cat.id] ?? cat.name}
                onChange={(e) => setEditNames({ ...editNames, [cat.id]: e.target.value })}
              />
              <span className="muted text-sm">{cat.item_count ?? 0} barang</span>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={loading}
                onClick={() => handleUpdate(cat.id)}
                className="btn btn-secondary"
              >
                Simpan
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={() => handleDelete(cat.id)}
                className="btn btn-warn"
              >
                Hapus
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
