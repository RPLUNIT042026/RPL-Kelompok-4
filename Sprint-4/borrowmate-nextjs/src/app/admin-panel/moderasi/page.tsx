import { AdminModerationClient } from "@/components/AdminModerationClient";
import { AdminTabs } from "@/components/AdminTabs";
import { AppShell } from "@/components/AppShell";
import { Hero } from "@/components/Hero";
import { requirePageAdmin } from "@/lib/services/auth";
import { getAdminModerationData, getUnreadNotificationCount } from "@/lib/services/queries";

export default async function AdminModerationPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const user = await requirePageAdmin();
  const sp = await searchParams;
  const tab = sp.tab === "barang" ? "barang" : "akun";

  const [unreadCount, data] = await Promise.all([
    getUnreadNotificationCount(user.id),
    getAdminModerationData(),
  ]);

  return (
    <AppShell
      user={user}
      unreadCount={unreadCount}
      active="admin"
      hero={
        <Hero
          title="Moderasi Akun & Barang"
          subtitle="Aktifkan atau nonaktifkan akun mahasiswa serta barang yang tidak layak."
        />
      }
    >
      <AdminTabs activeTab="moderasi" />
      <AdminModerationClient tab={tab} users={data.users} items={data.items} />
    </AppShell>
  );
}
