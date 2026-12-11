import Link from "next/link";
import { ArrowRight, Calendar, Image as ImageIcon } from "lucide-react";
import { fmtPeriod, isTransactionLate } from "@/lib/domain/dates";
import type { Transaction } from "@/lib/domain/types";
import { getCoverImage } from "@/lib/services/queries";
import { LateFlag, StatusBadge } from "./StatusBadge";

export function TxRow({ tx, viewerId }: { tx: Transaction; viewerId: string }) {
  const item = tx.item;
  const cover = item ? getCoverImage(item) : null;
  const isOwner = item?.owner_id === viewerId;
  const counterparty = isOwner
    ? tx.borrower?.full_name || tx.borrower?.username || "Peminjam"
    : item?.owner?.full_name || item?.owner?.username || "Pemilik";
  const late = isTransactionLate(tx.status, tx.end_date, tx.returned_at);

  return (
    <article className="card lift group flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center">
      <div className="flex items-start gap-4">
        <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-pine/15 bg-mist">
          {cover ? (
            <img
              src={cover.public_url}
              alt={item?.title ?? "Barang"}
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
          ) : (
            <div className="photo-ph h-full w-full">
              <ImageIcon className="h-6 w-6" aria-hidden="true" />
            </div>
          )}
        </div>
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={tx.status} />
            {late && <LateFlag />}
          </div>
          <h2 className="mt-1.5 font-serif text-lg font-bold text-pine">
            <Link href={`/transaksi/${tx.id}`} className="hover:underline">
              {item?.title ?? `Transaksi #${tx.id}`}
            </Link>
          </h2>
          <p className="muted mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
            <span className="inline-flex items-center gap-1">
              <Calendar className="h-4 w-4 text-pine" aria-hidden="true" />
              {fmtPeriod(tx.start_date, tx.end_date)}
            </span>
            <span>
              {isOwner ? "Peminjam:" : "Pemilik:"} <strong className="text-pine">{counterparty}</strong>
            </span>
          </p>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <Link href={`/transaksi/${tx.id}`} className="btn btn-secondary group-hover:bg-mist">
          Detail
          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}
