import { notFound, redirect } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { Hero } from "@/components/Hero";
import { RequestFormClient } from "@/components/RequestFormClient";
import { todayIsoDate } from "@/lib/domain/dates";
import { requirePageUser } from "@/lib/services/auth";
import { getItemDetail, getUnreadNotificationCount } from "@/lib/services/queries";

export default async function RequestCreatePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requirePageUser();
  const { id } = await params;
  const itemId = Number(id);
  if (!Number.isInteger(itemId)) notFound();

  const [unreadCount, item] = await Promise.all([
    getUnreadNotificationCount(user.id),
    getItemDetail(itemId, user),
  ]);

  if (!item) notFound();
  if (item.owner_id === user.id || !item.is_active || !item.is_available) {
    redirect(`/barang/${itemId}`);
  }

  return (
    <AppShell
      user={user}
      unreadCount={unreadCount}
      active="katalog"
      hero={
        <Hero
          title={`Ajukan Peminjaman: ${item.title}`}
          subtitle="Maksimal durasi peminjaman 7 hari."
          backHref={`/barang/${item.id}`}
          backLabel="Kembali ke detail barang"
        />
      }
    >
      <div className="max-w-2xl">
        <RequestFormClient itemId={item.id} todayIso={todayIsoDate()} />
      </div>
    </AppShell>
  );
}
