"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AlertBanner } from "@/components/AlertBanner";
import type { ActionButton } from "@/lib/domain/workflow";

export function TransactionActionsClient({
  txId,
  actions,
  noteText,
  canReview,
}: {
  txId: number;
  actions: ActionButton[];
  noteText: string;
  canReview: boolean;
}) {
  const router = useRouter();
  const [reason, setReason] = useState("");
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );
  const [loading, setLoading] = useState(false);

  const hasCancelOrReject = actions.some((a) => a.key === "tolak" || a.key === "batalkan");

  async function runAction(actionKey: string) {
    if (actionKey === "batalkan" && !window.confirm("Batalkan pengajuan peminjaman ini?")) {
      return;
    }
    setLoading(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/transactions/${txId}/action`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: actionKey, alasan: reason }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: "error", text: data.error ?? "Gagal memproses aksi." });
        return;
      }
      setFeedback({ type: "success", text: data.message });
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      {feedback && <AlertBanner variant={feedback.type} message={feedback.text} />}
      {noteText && <p className="muted text-sm">{noteText}</p>}

      {hasCancelOrReject && (
        <div>
          <label htmlFor="alasan" className="field-label">
            Catatan / alasan (opsional untuk tolak atau batal)
          </label>
          <input
            id="alasan"
            type="text"
            className="field-input"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Contoh: Barang sedang dipakai praktikum."
          />
        </div>
      )}

      {actions.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {actions.map((act) => {
            if (act.kind === "link" && act.key === "ulasan") {
              return canReview ? (
                <Link
                  key={act.key}
                  href={`/transaksi/${txId}/ulasan`}
                  className="btn btn-primary"
                >
                  {act.label}
                </Link>
              ) : (
                <span key={act.key} className="muted text-sm">
                  Anda sudah memberi ulasan untuk transaksi ini.
                </span>
              );
            }
            return (
              <button
                key={act.key}
                type="button"
                disabled={loading}
                onClick={() => runAction(act.key)}
                className={`btn ${act.style === "warn" ? "btn-warn" : "btn-primary"}`}
              >
                {act.label}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
