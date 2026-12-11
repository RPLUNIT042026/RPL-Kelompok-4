"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { AlertBanner } from "@/components/AlertBanner";
import { MAX_LOAN_DAYS } from "@/lib/domain/constants";
import { diffDays } from "@/lib/domain/dates";

export function RequestFormClient({
  itemId,
  todayIso,
}: {
  itemId: number;
  todayIso: string;
}) {
  const router = useRouter();
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [purpose, setPurpose] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  const durationNote = useMemo(() => {
    if (!startDate || !endDate) {
      return "Durasi akan dihitung setelah kedua tanggal dipilih.";
    }
    const days = diffDays(startDate, endDate);
    if (days <= 0) return "Tanggal kembali harus setelah tanggal pinjam.";
    if (days > MAX_LOAN_DAYS) {
      return `Durasi ${days} hari melebihi batas maksimal ${MAX_LOAN_DAYS} hari.`;
    }
    return `Durasi peminjaman: ${days} hari.`;
  }, [startDate, endDate]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setErrors({});
    try {
      const res = await fetch("/api/transactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          item_id: itemId,
          start_date: startDate,
          end_date: endDate,
          purpose,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrors(data.errors ?? { conflict: data.error ?? "Pengajuan gagal." });
        return;
      }
      router.push("/peminjaman?submitted=1");
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="card space-y-4 p-6" noValidate>
      {errors.conflict && <AlertBanner variant="error" message={errors.conflict} />}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="start_date" className="field-label">
            Tanggal pinjam
          </label>
          <input
            id="start_date"
            type="date"
            min={todayIso}
            className={`field-input ${errors.start_date ? "field-input-error" : ""}`}
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            required
          />
          {errors.start_date && <p className="field-error">{errors.start_date}</p>}
        </div>

        <div>
          <label htmlFor="end_date" className="field-label">
            Tanggal kembali
          </label>
          <input
            id="end_date"
            type="date"
            min={startDate || todayIso}
            className={`field-input ${errors.end_date ? "field-input-error" : ""}`}
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            required
          />
          {errors.end_date && <p className="field-error">{errors.end_date}</p>}
        </div>
      </div>

      <p className="rounded-xl border border-pine-border/50 bg-mist px-4 py-2.5 text-sm font-medium text-pine">
        {durationNote}
      </p>

      <div>
        <label htmlFor="purpose" className="field-label">
          Tujuan penggunaan
        </label>
        <textarea
          id="purpose"
          rows={3}
          className={`field-input ${errors.purpose ? "field-input-error" : ""}`}
          value={purpose}
          onChange={(e) => setPurpose(e.target.value)}
          placeholder="Contoh: Untuk dokumentasi praktikum minggu ini."
          required
        />
        {errors.purpose && <p className="field-error">{errors.purpose}</p>}
      </div>

      <button type="submit" disabled={loading} className="btn btn-primary">
        {loading ? "Mengirim..." : "Kirim pengajuan"}
      </button>
    </form>
  );
}
