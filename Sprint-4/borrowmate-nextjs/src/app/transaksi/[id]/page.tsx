import Link from "next/link";
import { notFound } from "next/navigation";
import { Check, Circle, MessageCircle, Phone } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Hero } from "@/components/Hero";
import { LateFlag, StatusBadge } from "@/components/StatusBadge";
import { TransactionActionsClient } from "@/components/TransactionActionsClient";
import { fmtDate, fmtPeriod, isTransactionLate } from "@/lib/domain/dates";
import { toWhatsAppUrl } from "@/lib/domain/phone";
import { actionsFor, buildTimeline } from "@/lib/domain/workflow";
import { requirePageUser } from "@/lib/services/auth";
import { getTransactionDetail, getUnreadNotificationCount } from "@/lib/services/queries";

export default async function TransactionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requirePageUser();
  const { id } = await params;
  const txId = Number(id);
  if (!Number.isInteger(txId)) notFound();

  const [unreadCount, detail] = await Promise.all([
    getUnreadNotificationCount(user.id),
    getTransactionDetail(txId, user),
  ]);

  if (!detail) notFound();

  const { tx, role, events, alreadyReviewed } = detail;
  const { actions, note } = actionsFor(tx.status, role);
  const timeline = buildTimeline(
    tx.status,
    events.map((e) => ({ status: e.status, dateText: fmtDate(e.created_at) }))
  );
  const late = isTransactionLate(tx.status, tx.end_date, tx.returned_at);

  const ownerPhone = tx.item?.owner?.phone_number?.trim() || "";
  const borrowerPhone = tx.borrower?.phone_number?.trim() || "";
  const contactPhone = role === "pemilik" ? borrowerPhone : ownerPhone;
  const contactWa = toWhatsAppUrl(contactPhone);

  return (
    <AppShell
      user={user}
      unreadCount={unreadCount}
      active="peminjaman"
      hero={
        <Hero
          title={tx.item?.title ?? `Transaksi #${tx.id}`}
          subtitle={`Periode ${fmtPeriod(tx.start_date, tx.end_date)}`}
          backHref="/peminjaman"
          backLabel="Kembali ke Peminjaman"
        />
      }
    >
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <div className="card space-y-4 p-6">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={tx.status} />
              {late && <LateFlag />}
            </div>

            <dl className="grid gap-3 text-sm sm:grid-cols-2">
              <div>
                <dt className="muted">Barang</dt>
                <dd className="font-semibold text-pine">
                  <Link href={`/barang/${tx.item_id}`} className="underline">
                    {tx.item?.title}
                  </Link>
                </dd>
              </div>
              <div>
                <dt className="muted">Periode</dt>
                <dd className="font-semibold text-pine">
                  {fmtPeriod(tx.start_date, tx.end_date)}
                </dd>
              </div>
              <div>
                <dt className="muted">Pemilik</dt>
                <dd className="font-semibold text-pine">
                  {tx.item?.owner?.full_name || tx.item?.owner?.username}
                </dd>
              </div>
              <div>
                <dt className="muted">Peminjam</dt>
                <dd className="font-semibold text-pine">
                  {tx.borrower?.full_name || tx.borrower?.username}
                </dd>
              </div>
              {contactPhone && (
                <div className="sm:col-span-2">
                  <dt className="muted">
                    Kontak {role === "pemilik" ? "Peminjam" : "Pemilik"}
                  </dt>
                  <dd className="mt-0.5 flex flex-wrap items-center gap-3 font-semibold text-pine">
                    <span className="inline-flex items-center gap-1.5">
                      <Phone className="h-4 w-4" aria-hidden="true" />
                      {contactPhone}
                    </span>
                    {contactWa && (
                      <a
                        href={contactWa}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-lake-dark underline underline-offset-4"
                      >
                        <MessageCircle className="h-4 w-4" aria-hidden="true" />
                        Chat WhatsApp
                      </a>
                    )}
                  </dd>
                </div>
              )}
              <div className="sm:col-span-2">
                <dt className="muted">Tujuan penggunaan</dt>
                <dd className="text-pine">{tx.purpose}</dd>
              </div>
              {tx.decision_note && (
                <div className="sm:col-span-2">
                  <dt className="muted">Catatan keputusan</dt>
                  <dd className="text-pine">{tx.decision_note}</dd>
                </div>
              )}
            </dl>

            <div className="border-t border-pine/15 pt-4">
              <TransactionActionsClient
                txId={tx.id}
                actions={actions}
                noteText={note}
                canReview={tx.status === "selesai" && !alreadyReviewed}
              />
            </div>
          </div>
        </div>

        <aside className="card p-6">
          <h2 className="section-title">Garis Waktu</h2>
          <ol className="relative mt-4 space-y-5 before:absolute before:bottom-3 before:left-3 before:top-3 before:w-0.5 before:bg-pine-border/40">
            {timeline.map((step, idx) => (
              <li key={idx} className="relative flex items-start gap-3">
                <span
                  className={`relative z-10 mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition-colors ${
                    step.done
                      ? "border-pine bg-pine text-white shadow-xs"
                      : "border-pine-border bg-white text-pine-soft"
                  }`}
                >
                  {step.done ? (
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <Circle className="h-2.5 w-2.5" aria-hidden="true" />
                  )}
                </span>
                <div>
                  <p className={`text-sm font-semibold ${step.done ? "text-pine" : "text-pine-soft"}`}>
                    {step.label}
                  </p>
                  <p className="muted text-xs">{step.date}</p>
                </div>
              </li>
            ))}
          </ol>
        </aside>
      </div>
    </AppShell>
  );
}
