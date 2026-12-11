import { AppShell } from "@/components/AppShell";
import { EmptyState } from "@/components/EmptyState";
import { Hero } from "@/components/Hero";
import { NotificationsClient } from "@/components/NotificationsClient";
import { requirePageUser } from "@/lib/services/auth";
import { getNotifications, getUnreadNotificationCount } from "@/lib/services/queries";

export default async function NotificationsPage() {
  const user = await requirePageUser();
  const [unreadCount, items] = await Promise.all([
    getUnreadNotificationCount(user.id),
    getNotifications(user.id),
  ]);

  return (
    <AppShell
      user={user}
      unreadCount={unreadCount}
      active="notifikasi"
      hero={
        <Hero
          title="Notifikasi"
          subtitle="Pemberitahuan pengajuan, persetujuan, dan pengembalian barang."
        />
      }
    >
      {items.length === 0 ? (
        <EmptyState
          title="Belum ada notifikasi"
          description="Semua pembaruan transaksi peminjaman Anda akan muncul di sini."
          actionHref="/"
          actionLabel="Kembali ke katalog"
        />
      ) : (
        <NotificationsClient items={items} />
      )}
    </AppShell>
  );
}
