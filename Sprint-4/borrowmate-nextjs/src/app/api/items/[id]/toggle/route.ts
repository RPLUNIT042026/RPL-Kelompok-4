import { NextResponse } from "next/server";
import { requireApiUser } from "@/lib/services/auth";
import { createServerSupabase } from "@/lib/supabase/server";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiUser();
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const itemId = Number(id);
  const supabase = await createServerSupabase();

  const { data: item } = await supabase
    .from("items")
    .select("id, is_available")
    .eq("id", itemId)
    .eq("owner_id", auth.profile.id)
    .maybeSingle();

  if (!item) {
    return NextResponse.json({ error: "Barang tidak ditemukan." }, { status: 404 });
  }

  const nextAvailable = !item.is_available;
  const { error } = await supabase
    .from("items")
    .update({ is_available: nextAvailable })
    .eq("id", itemId);

  if (error) {
    return NextResponse.json({ error: "Gagal mengubah ketersediaan." }, { status: 500 });
  }

  return NextResponse.json({
    ok: true,
    is_available: nextAvailable,
    message: nextAvailable
      ? "Barang ditampilkan di katalog."
      : "Barang disembunyikan dari katalog.",
  });
}
