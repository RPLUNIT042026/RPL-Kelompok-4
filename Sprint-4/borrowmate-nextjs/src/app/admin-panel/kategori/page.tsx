import { AdminCategoriesClient } from "@/components/AdminCategoriesClient";
import { AdminTabs } from "@/components/AdminTabs";
import { AppShell } from "@/components/AppShell";
import { Hero } from "@/components/Hero";
import { requirePageAdmin } from "@/lib/services/auth";
import { getAdminCategoriesData, getUnreadNotificationCount } from "@/lib/services/queries";

export default async function AdminCategoriesPage() {
  const user = await requirePageAdmin();
  const [unreadCount, categories] = await Promise.all([
    getUnreadNotificationCount(user.id),
    getAdminCategoriesData(),
  ]);

  return (
    <AppShell
      user={user}
      unreadCount={unreadCount}
      active="admin"
      hero={<Hero title="Kelola Kategori" subtitle="Atur kategori barang yang tersedia di katalog." />}
    >
      <AdminTabs activeTab="kategori" />
      <AdminCategoriesClient categories={categories} />
    </AppShell>
  );
}
