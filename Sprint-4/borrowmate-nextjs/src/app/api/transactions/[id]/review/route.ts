import { NextResponse } from "next/server";
import { displayName, requireApiUser } from "@/lib/services/auth";
import { createAdminSupabase } from "@/lib/supabase/admin";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiUser();
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const txId = Number(id);
  const body = await request.json().catch(() => ({}));
  const rating = Number(body.rating);
  const comment = String(body.comment ?? "").trim();

  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return NextResponse.json(
      { errors: { rating: "Pilih penilaian bintang 1 sampai 5." } },
      { status: 400 }
    );
  }

  const admin = createAdminSupabase();
  const { data: tx } = await admin
    .from("transactions")
    .select("id, status, borrower_id, item:items!transactions_item_id_fkey(owner_id, title)")
    .eq("id", txId)
    .maybeSingle();

  if (!tx) {
    return NextResponse.json({ error: "Transaksi tidak ditemukan." }, { status: 404 });
  }

  const itemInfo = tx.item as unknown as { owner_id: string; title: string };
  const isOwner = itemInfo.owner_id === auth.profile.id;
  const isBorrower = tx.borrower_id === auth.profile.id;
  if (!isOwner && !isBorrower) {
    return NextResponse.json({ error: "Transaksi tidak ditemukan." }, { status: 404 });
  }

  if (tx.status !== "selesai") {
    return NextResponse.json(
      { error: "Ulasan hanya dapat diberikan setelah transaksi selesai." },
      { status: 400 }
    );
  }

  const { data: existing } = await admin
    .from("reviews")
    .select("id")
    .eq("transaction_id", txId)
    .eq("reviewer_id", auth.profile.id)
    .maybeSingle();

  if (existing) {
    return NextResponse.json(
      { error: "Anda sudah memberi ulasan untuk transaksi ini." },
      { status: 400 }
    );
  }

  const revieweeId = isOwner ? tx.borrower_id : itemInfo.owner_id;
  const { error: insertErr } = await admin.from("reviews").insert({
    transaction_id: txId,
    reviewer_id: auth.profile.id,
    reviewee_id: revieweeId,
    rating,
    comment,
  });

  if (insertErr) {
    return NextResponse.json({ error: "Gagal menyimpan ulasan." }, { status: 500 });
  }

  await admin.from("notifications").insert({
    recipient_id: revieweeId,
    message: `${displayName(auth.profile)} memberi Anda ulasan ${rating} dari 5 untuk ${itemInfo.title}.`.slice(
      0,
      255
    ),
    url: "/profil",
  });

  return NextResponse.json({ ok: true, message: "Terima kasih, ulasan Anda tersimpan." });
}
