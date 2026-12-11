import Link from "next/link";
import { AlertBanner } from "@/components/AlertBanner";
import { AppShell } from "@/components/AppShell";
import { EmptyState } from "@/components/EmptyState";
import { Hero } from "@/components/Hero";
import { TxRow } from "@/components/TxRow";
import { STATUS_FILTERS } from "@/lib/domain/constants";
import { requirePageUser } from "@/lib/services/auth";
import { getMyRequests, getUnreadNotificationCount } from "@/lib/services/queries";

export default async function MyRequestsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; submitted?: string }>;
}) {
  const user = await requirePageUser();
  const sp = await searchParams;
  const status = sp.status ?? "";
  const submitted = sp.submitted === "1";

  const [unreadCount, transactions] = await Promise.all([
    getUnreadNotificationCount(user.id),
    getMyRequests(user.id, status),
  ]);

  return (
    <AppShell
      user={user}
      unreadCount={unreadCount}
      active="peminjaman"
      hero={
        <Hero
          title="Peminjaman Saya"
          subtitle="Pantau status pengajuan dan barang yang sedang Anda pinjam."
        />
      }
    >
      {submitted && (
        <div className="mb-4">
          <AlertBanner
            variant="success"
            message="Pengajuan terkirim. Pemilik akan menanggapi dalam 2 hari."
          />
        </div>
      )}

      <div className="mb-6 flex flex-wrap gap-2">
        {STATUS_FILTERS.map((f) => (
          <Link
            key={f.value}
            href={f.value ? `/peminjaman?status=${f.value}` : "/peminjaman"}
            className="pill"
            aria-current={status === f.value ? "true" : undefined}
          >
            {f.label}
          </Link>
        ))}
      </div>

      {transactions.length === 0 ? (
        <EmptyState
          title="Belum ada peminjaman"
          description="Ajukan peminjaman dari katalog barang untuk mulai meminjam."
          actionHref="/"
          actionLabel="Jelajahi katalog"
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
