import Link from "next/link";
import { ArrowRight, Image as ImageIcon, MapPin } from "lucide-react";
import type { Item } from "@/lib/domain/types";
import { getCoverImage } from "@/lib/services/queries";

export function ItemCard({ item, viewerId }: { item: Item; viewerId: string }) {
  const cover = getCoverImage(item);
  const isOwner = item.owner_id === viewerId;
  const ownerName = item.owner?.full_name || item.owner?.username || "Mahasiswa";

  return (
    <article className="card lift group flex flex-col overflow-hidden">
      <Link
        href={`/barang/${item.id}`}
        className="relative block aspect-[4/3] w-full overflow-hidden bg-mist"
      >
        {cover ? (
          <img
            src={cover.public_url}
            alt={item.title}
            className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
          />
        ) : (
          <div className="photo-ph h-full w-full">
            <ImageIcon className="h-10 w-10 transition-transform duration-300 group-hover:scale-110" aria-hidden="true" />
          </div>
        )}
        <span className="absolute left-3 top-3 rounded-full border border-pine/20 bg-white/95 px-2.5 py-0.5 text-xs font-semibold text-pine shadow-sm backdrop-blur-xs">
          {item.category?.name ?? "Umum"}
        </span>
      </Link>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex flex-wrap items-center gap-2">
          {item.on_loan ? (
            <span className="tag border-pine bg-sand">Sedang dipinjam</span>
          ) : (
            <span className="tag border-pine-border bg-status-selesai">Tersedia</span>
          )}
          {isOwner && <span className="tag border-lake-dark bg-white">Milik Anda</span>}
        </div>

        <h2 className="mt-2.5 font-serif text-lg font-bold text-pine">
          <Link href={`/barang/${item.id}`} className="hover:underline">
            {item.title}
          </Link>
        </h2>
        <p className="muted mt-1 line-clamp-2 text-sm">{item.description}</p>

        <div className="mt-auto flex items-center justify-between gap-2 border-t border-pine/10 pt-3.5 text-sm text-pine-soft">
          <span className="flex items-center gap-1.5 truncate">
            <MapPin className="h-4 w-4 shrink-0 text-pine" aria-hidden="true" />
            <span className="truncate">{item.pickup_location}</span>
          </span>
          <span className="inline-flex shrink-0 items-center gap-1 font-semibold text-pine">
            {ownerName}
            <ArrowRight
              className="h-3.5 w-3.5 opacity-0 transition-all duration-200 group-hover:translate-x-0.5 group-hover:opacity-100"
              aria-hidden="true"
            />
          </span>
        </div>
      </div>
    </article>
  );
}
