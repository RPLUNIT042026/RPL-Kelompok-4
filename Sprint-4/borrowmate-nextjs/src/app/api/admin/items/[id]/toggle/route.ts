import { NextResponse } from "next/server";
import { requireApiAdmin } from "@/lib/services/auth";
import { createAdminSupabase } from "@/lib/supabase/admin";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAdmin();
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const itemId = Number(id);
  const admin = createAdminSupabase();

  const { data: item } = await admin
    .from("items")
    .select("id, is_active")
    .eq("id", itemId)
    .maybeSingle();

  if (!item) {
    return NextResponse.json({ error: "Barang tidak ditemukan." }, { status: 404 });
  }

  const nextActive = !item.is_active;
  const { error } = await admin
    .from("items")
    .update({ is_active: nextActive })
    .eq("id", itemId);

  if (error) {
    return NextResponse.json({ error: "Gagal mengubah status barang." }, { status: 500 });
  }

  return NextResponse.json({
    ok: true,
    is_active: nextActive,
    message: nextActive
      ? "Barang diaktifkan kembali."
      : "Barang dinonaktifkan dan tidak tampil di katalog.",
  });
}
