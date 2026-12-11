import { AppShell } from "@/components/AppShell";
import { Hero } from "@/components/Hero";
import { ItemFormClient } from "@/components/ItemFormClient";
import { requirePageUser } from "@/lib/services/auth";
import { getAllCategories, getUnreadNotificationCount } from "@/lib/services/queries";

export default async function ItemCreatePage() {
  const user = await requirePageUser();
  const [unreadCount, categories] = await Promise.all([
    getUnreadNotificationCount(user.id),
    getAllCategories(),
  ]);

  return (
    <AppShell
      user={user}
      unreadCount={unreadCount}
      active="barang"
      hero={
        <Hero
          title="Tambah Barang"
          subtitle="Lengkapi informasi barang agar mudah ditemukan peminjam."
          backHref="/barang-saya"
          backLabel="Kembali ke Barang saya"
        />
      }
    >
      <div className="max-w-2xl">
        <ItemFormClient categories={categories} />
      </div>
    </AppShell>
  );
}
