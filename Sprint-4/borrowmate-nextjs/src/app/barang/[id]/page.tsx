import Link from "next/link";
import { notFound } from "next/navigation";
import { Image as ImageIcon, MapPin, MessageCircle, Pencil, Phone, User } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Hero } from "@/components/Hero";
import { toWhatsAppUrl } from "@/lib/domain/phone";
import { requirePageUser } from "@/lib/services/auth";
import { getItemDetail, getUnreadNotificationCount } from "@/lib/services/queries";

export default async function ItemDetailPage({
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

  const isOwner = item.owner_id === user.id;
  const ownerName = item.owner?.full_name || item.owner?.username || "Mahasiswa";
  const ownerPhone = item.owner?.phone_number?.trim() || "";
  const waUrl = toWhatsAppUrl(ownerPhone);
  const rules = item.borrowing_rules
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean);
  const canBorrow = !isOwner && item.is_active && item.is_available;

  return (
    <AppShell
      user={user}
      unreadCount={unreadCount}
      active="katalog"
      hero={
        <Hero
          title={item.title}
          subtitle={`${item.category?.name ?? "Umum"} · Kondisi ${item.condition}`}
          backHref="/"
          backLabel="Kembali ke katalog"
        />
      }
    >
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <div className="card overflow-hidden">
            {item.images && item.images.length > 0 ? (
              <div className="grid gap-2 p-3 sm:grid-cols-2">
                {item.images.map((img) => (
                  <img
                    key={img.id}
                    src={img.public_url}
                    alt={img.caption || item.title}
                    className="aspect-[4/3] w-full rounded-xl object-cover"
                  />
                ))}
              </div>
            ) : (
              <div className="photo-ph aspect-[16/9] w-full">
                <ImageIcon className="h-12 w-12" aria-hidden="true" />
              </div>
            )}
          </div>

          <div className="card space-y-4 p-6">
            <div>
              <h2 className="section-title">Deskripsi</h2>
              <p className="mt-2 whitespace-pre-line text-pine">{item.description}</p>
            </div>
            {rules.length > 0 && (
              <div className="border-t border-pine/15 pt-4">
                <h2 className="section-title">Aturan Peminjaman</h2>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-pine">
                  {rules.map((rule, idx) => (
                    <li key={idx}>{rule}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>

        <aside className="space-y-4">
          <div className="card space-y-4 p-6">
            <div className="flex flex-wrap gap-2">
              <span className="tag border-pine-border bg-mist">{item.condition}</span>
              {item.on_loan ? (
                <span className="tag border-pine bg-sand">Sedang dipinjam</span>
              ) : item.is_available && item.is_active ? (
                <span className="tag border-pine-border bg-status-selesai">Tersedia</span>
              ) : (
                <span className="tag border-pine bg-sand">Tidak tersedia</span>
              )}
            </div>

            <div className="space-y-2.5 text-sm">
              <p className="flex items-center gap-2 text-pine">
                <User className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  Pemilik: <strong>{ownerName}</strong>
                </span>
              </p>
              <p className="flex items-center gap-2 text-pine">
                <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Lokasi: {item.pickup_location}</span>
              </p>
              <div className="flex items-start gap-2 text-pine">
                <Phone className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                {ownerPhone ? (
                  <div className="space-y-1">
                    <p>
                      No. HP: <strong>{ownerPhone}</strong>
                    </p>
                    {waUrl && !isOwner && (
                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 font-semibold text-lake-dark underline underline-offset-4"
                      >
                        <MessageCircle className="h-4 w-4" aria-hidden="true" />
                        Hubungi via WhatsApp
                      </a>
                    )}
                  </div>
                ) : (
                  <p className="muted">
                    Pemilik belum mencantumkan nomor HP.{" "}
                    {isOwner && (
                      <Link href="/profil" className="font-semibold text-lake-dark underline">
                        Isi di Profil
                      </Link>
                    )}
                  </p>
                )}
              </div>
            </div>

            <div className="border-t border-pine/15 pt-4">
              {isOwner ? (
                <Link href={`/barang-saya/${item.id}/ubah`} className="btn btn-secondary btn-block">
                  <Pencil className="h-4 w-4" aria-hidden="true" />
                  Ubah barang ini
                </Link>
              ) : canBorrow ? (
                <Link href={`/barang/${item.id}/ajukan`} className="btn btn-primary btn-block">
                  Ajukan peminjaman
                </Link>
              ) : (
                <button type="button" disabled className="btn btn-disabled btn-block">
                  Tidak dapat diajukan saat ini
                </button>
              )}
            </div>
          </div>
        </aside>
      </div>
    </AppShell>
  );
}
