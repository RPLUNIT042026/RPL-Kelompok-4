"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Star } from "lucide-react";
import { AlertBanner } from "@/components/AlertBanner";
import { RATING_LABELS } from "@/lib/domain/constants";

export function ReviewFormClient({ txId }: { txId: number }) {
  const router = useRouter();
  const [rating, setRating] = useState<number>(5);
  const [comment, setComment] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/transactions/${txId}/review`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rating, comment }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.errors?.rating ?? data.error ?? "Gagal menyimpan ulasan.");
        return;
      }
      router.push("/riwayat?reviewed=1");
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="card space-y-5 p-6">
      {error && <AlertBanner variant="error" message={error} />}

      <fieldset>
        <legend className="field-label">Penilaian</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {RATING_LABELS.map((r) => (
            <button
              key={r.n}
              type="button"
              onClick={() => setRating(r.n)}
              className={`pill gap-1.5 ${rating === r.n ? "border-pine bg-sage font-bold" : ""}`}
            >
              <Star
                className={`h-4 w-4 ${rating === r.n ? "fill-current" : ""}`}
                aria-hidden="true"
              />
              {r.n} · {r.label}
            </button>
          ))}
        </div>
      </fieldset>

      <div>
        <label htmlFor="comment" className="field-label">
          Komentar (opsional)
        </label>
        <textarea
          id="comment"
          rows={3}
          className="field-input"
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="Bagikan pengalaman Anda selama transaksi ini."
        />
      </div>

      <button type="submit" disabled={loading} className="btn btn-primary">
        {loading ? "Menyimpan..." : "Kirim ulasan"}
      </button>
    </form>
  );
}
