import Link from "next/link";
import { Image as ImageIcon, Plus } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { EmptyState } from "@/components/EmptyState";
import { Hero } from "@/components/Hero";
import { MyItemActions } from "@/components/MyItemActions";
import { requirePageUser } from "@/lib/services/auth";
import { getCoverImage, getMyItems, getUnreadNotificationCount } from "@/lib/services/queries";

export default async function MyItemsPage() {
  const user = await requirePageUser();
  const [unreadCount, items] = await Promise.all([
    getUnreadNotificationCount(user.id),
    getMyItems(user.id),
  ]);

  return (
    <AppShell
      user={user}
      unreadCount={unreadCount}
      active="barang"
      hero={
        <Hero
          title="Barang Saya"
          subtitle="Kelola barang yang Anda tawarkan untuk dipinjam mahasiswa lain."
          actions={
            <Link href="/barang-saya/tambah" className="btn btn-sand">
              <Plus className="h-5 w-5" aria-hidden="true" />
              Tambah barang
            </Link>
          }
        />
      }
    >
      {items.length === 0 ? (
        <EmptyState
          title="Belum ada barang"
          description="Tambahkan barang pertama Anda agar dapat dipinjam oleh mahasiswa lain."
          actionHref="/barang-saya/tambah"
          actionLabel="Tambah barang"
        />
      ) : (
        <div className="stagger space-y-4">
          {items.map((item) => {
            const cover = getCoverImage(item);
            const canDelete = (item.tx_count ?? 0) === 0;
            return (
              <article
                key={item.id}
                className="card flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center"
              >
                <div className="flex items-start gap-4">
                  <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-mist">
                    {cover ? (
                      <img
                        src={cover.public_url}
                        alt={item.title}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="photo-ph h-full w-full">
                        <ImageIcon className="h-6 w-6" aria-hidden="true" />
                      </div>
                    )}
                  </div>
                  <div>
                    <div className="flex flex-wrap gap-2">
                      <span className="tag border-pine-border bg-mist">
                        {item.category?.name ?? "Umum"}
                      </span>
                      {!item.is_active ? (
                        <span className="tag border-pine bg-sand">Dinonaktifkan admin</span>
                      ) : item.on_loan ? (
                        <span className="tag border-pine bg-sand">Sedang dipinjam</span>
                      ) : item.is_available ? (
                        <span className="tag border-pine-border bg-status-selesai">
                          Ditampilkan
                        </span>
                      ) : (
                        <span className="tag border-pine-border bg-white">Disembunyikan</span>
                      )}
                    </div>
                    <h2 className="mt-1.5 font-serif text-lg font-bold text-pine">
                      <Link href={`/barang/${item.id}`} className="hover:underline">
                        {item.title}
                      </Link>
                    </h2>
                    {!canDelete && (
                      <p className="muted mt-0.5 text-xs">
                        Barang yang punya transaksi tidak dapat dihapus. Sembunyikan saja.
                      </p>
                    )}
                  </div>
                </div>
                <MyItemActions
                  itemId={item.id}
                  isAvailable={item.is_available}
                  canDelete={canDelete}
                />
              </article>
            );
          })}
        </div>
      )}
    </AppShell>
  );
}
