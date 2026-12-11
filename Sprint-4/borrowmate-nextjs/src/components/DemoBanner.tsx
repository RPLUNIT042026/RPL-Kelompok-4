"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { LogOut, Sparkles } from "lucide-react";

export function DemoBanner() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleExitDemo() {
    setLoading(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/masuk");
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="border-b-2 border-pine-border bg-sand text-pine">
      <div className="container-page flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
        <p className="flex items-center gap-2 font-medium">
          <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            Anda sedang memakai <strong>Akun Demo</strong>. Data akun ini otomatis dihapus saat
            keluar.
          </span>
        </p>
        <button
          type="button"
          onClick={handleExitDemo}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-lg border border-pine bg-white px-3 py-1 text-xs font-semibold text-pine hover:bg-mist"
        >
          <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
          {loading ? "Menghapus..." : "Keluar & Hapus Demo"}
        </button>
      </div>
    </div>
  );
}
