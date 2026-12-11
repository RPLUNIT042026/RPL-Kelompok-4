import { notFound } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { Hero } from "@/components/Hero";
import { ItemFormClient } from "@/components/ItemFormClient";
import { requirePageUser } from "@/lib/services/auth";
import {
  getAllCategories,
  getItemDetail,
  getUnreadNotificationCount,
} from "@/lib/services/queries";

export default async function ItemEditPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requirePageUser();
  const { id } = await params;
  const itemId = Number(id);
  if (!Number.isInteger(itemId)) notFound();

  const [unreadCount, item, categories] = await Promise.all([
    getUnreadNotificationCount(user.id),
    getItemDetail(itemId, user),
    getAllCategories(),
  ]);

  if (!item || item.owner_id !== user.id) notFound();

  return (
    <AppShell
      user={user}
      unreadCount={unreadCount}
      active="barang"
      hero={
        <Hero
          title={`Ubah: ${item.title}`}
          backHref="/barang-saya"
          backLabel="Kembali ke Barang saya"
        />
      }
    >
      <div className="max-w-2xl">
        <ItemFormClient categories={categories} item={item} />
      </div>
    </AppShell>
  );
}
