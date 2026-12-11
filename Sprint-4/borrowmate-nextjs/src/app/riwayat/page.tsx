import Link from "next/link";
import { AlertBanner } from "@/components/AlertBanner";
import { AppShell } from "@/components/AppShell";
import { EmptyState } from "@/components/EmptyState";
import { Hero } from "@/components/Hero";
import { TxRow } from "@/components/TxRow";
import { HISTORY_FILTERS } from "@/lib/domain/constants";
import { requirePageUser } from "@/lib/services/auth";
import { getHistory, getUnreadNotificationCount } from "@/lib/services/queries";

export default async function HistoryPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; reviewed?: string }>;
}) {
  const user = await requirePageUser();
  const sp = await searchParams;
  const status = sp.status ?? "";
  const reviewed = sp.reviewed === "1";

  const [unreadCount, transactions] = await Promise.all([
    getUnreadNotificationCount(user.id),
    getHistory(user.id, status),
  ]);

  return (
    <AppShell
      user={user}
      unreadCount={unreadCount}
      active="riwayat"
      hero={
        <Hero
          title="Riwayat Transaksi"
          subtitle="Daftar peminjaman yang sudah selesai, ditolak, atau dibatalkan."
        />
      }
    >
      {reviewed && (
        <div className="mb-4">
          <AlertBanner variant="success" message="Terima kasih, ulasan Anda tersimpan." />
        </div>
      )}

      <div className="mb-6 flex flex-wrap gap-2">
        {HISTORY_FILTERS.map((f) => (
          <Link
            key={f.value}
            href={f.value ? `/riwayat?status=${f.value}` : "/riwayat"}
            className="pill"
            aria-current={status === f.value ? "true" : undefined}
          >
            {f.label}
          </Link>
        ))}
      </div>

      {transactions.length === 0 ? (
        <EmptyState
          title="Belum ada riwayat"
          description="Transaksi yang sudah selesai akan tercatat di sini."
          actionHref="/"
          actionLabel="Kembali ke katalog"
        />
      ) : (
        <div className="stagger space-y-3">
          {transactions.map((tx) => (
            <TxRow key={tx.id} tx={tx} viewerId={user.id} />
          ))}
        </div>
      )}
    </AppShell>
  );
}
