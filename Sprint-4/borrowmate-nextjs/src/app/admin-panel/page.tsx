import { AdminTabs } from "@/components/AdminTabs";
import { AppShell } from "@/components/AppShell";
import { Hero } from "@/components/Hero";
import { StatusBadge } from "@/components/StatusBadge";
import { requirePageAdmin } from "@/lib/services/auth";
import { getAdminDashboardData, getUnreadNotificationCount } from "@/lib/services/queries";

export default async function AdminDashboardPage() {
  const user = await requirePageAdmin();
  const [unreadCount, data] = await Promise.all([
    getUnreadNotificationCount(user.id),
    getAdminDashboardData(),
  ]);

  return (
    <AppShell
      user={user}
      unreadCount={unreadCount}
      active="admin"
      hero={
        <Hero
          title="Panel Admin"
          subtitle="Ringkasan statistik pengguna, barang, dan transaksi BorrowMate."
        />
      }
    >
      <AdminTabs activeTab="dashboard" />

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <div className="card p-5">
          <p className="muted text-sm">Total Pengguna</p>
          <p className="mt-1 font-serif text-3xl font-bold text-pine">{data.stats.user_total}</p>
        </div>
        <div className="card p-5">
          <p className="muted text-sm">Total Barang</p>
          <p className="mt-1 font-serif text-3xl font-bold text-pine">{data.stats.item_total}</p>
        </div>
        <div className="card p-5">
          <p className="muted text-sm">Total Transaksi</p>
          <p className="mt-1 font-serif text-3xl font-bold text-pine">{data.stats.tx_total}</p>
        </div>
      </div>

      <div className="card overflow-hidden p-6">
        <h2 className="section-title mb-4">Distribusi Status Transaksi</h2>
        <div className="overflow-x-auto">
          <table className="table-base">
            <caption className="sr-only">Ringkasan jumlah transaksi berdasarkan status</caption>
            <thead>
              <tr>
                <th scope="col">Status</th>
                <th scope="col">Jumlah</th>
                <th scope="col">Persentase</th>
              </tr>
            </thead>
            <tbody>
              {data.perStatus.map((row) => (
                <tr key={row.key}>
                  <th scope="row">
                    <StatusBadge status={row.key} />
                  </th>
                  <td>{row.count}</td>
                  <td>{row.percent}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AppShell>
  );
}
