import { AppShell } from "@/components/AppShell";
import { EmptyState } from "@/components/EmptyState";
import { Hero } from "@/components/Hero";
import { TxRow } from "@/components/TxRow";
import { requirePageUser } from "@/lib/services/auth";
import { getIncomingRequests, getUnreadNotificationCount } from "@/lib/services/queries";

export default async function IncomingRequestsPage() {
  const user = await requirePageUser();
  const [unreadCount, transactions] = await Promise.all([
    getUnreadNotificationCount(user.id),
    getIncomingRequests(user.id),
  ]);

  return (
    <AppShell
      user={user}
      unreadCount={unreadCount}
      active="permintaan"
      hero={
        <Hero
          title="Permintaan Masuk"
          subtitle="Pengajuan peminjaman barang Anda yang menunggu keputusan."
        />
      }
    >
      {transactions.length === 0 ? (
        <EmptyState
          title="Belum ada permintaan masuk"
          description="Permintaan peminjaman baru untuk barang Anda akan muncul di sini."
          actionHref="/barang-saya"
          actionLabel="Kelola barang saya"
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
