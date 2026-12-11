import { notFound, redirect } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import { Hero } from "@/components/Hero";
import { ReviewFormClient } from "@/components/ReviewFormClient";
import { requirePageUser } from "@/lib/services/auth";
import { getTransactionDetail, getUnreadNotificationCount } from "@/lib/services/queries";

export default async function ReviewCreatePage({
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

  if (!detail || detail.role === "pengamat") notFound();
  if (detail.tx.status !== "selesai" || detail.alreadyReviewed) {
    redirect(`/transaksi/${txId}`);
  }

  return (
    <AppShell
      user={user}
      unreadCount={unreadCount}
      active="riwayat"
      hero={
        <Hero
          title="Beri Ulasan"
          subtitle={`Transaksi: ${detail.tx.item?.title}`}
          backHref={`/transaksi/${txId}`}
          backLabel="Kembali ke detail transaksi"
        />
      }
    >
      <div className="max-w-xl">
        <ReviewFormClient txId={txId} />
      </div>
    </AppShell>
  );
}
