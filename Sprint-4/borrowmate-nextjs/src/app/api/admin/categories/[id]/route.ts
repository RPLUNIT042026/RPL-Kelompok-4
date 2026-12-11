import { NextResponse } from "next/server";
import { requireApiAdmin } from "@/lib/services/auth";
import { createServerSupabase } from "@/lib/supabase/server";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAdmin();
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const catId = Number(id);
  const body = await request.json().catch(() => ({}));
  const name = String(body.name ?? "").trim();

  if (!name) {
    return NextResponse.json({ error: "Nama kategori wajib diisi." }, { status: 400 });
  }

  const supabase = await createServerSupabase();
  const { data: dup } = await supabase
    .from("categories")
    .select("id")
    .ilike("name", name)
    .neq("id", catId)
    .maybeSingle();

  if (dup) {
    return NextResponse.json({ error: "Nama kategori sudah ada." }, { status: 400 });
  }

  const { error } = await supabase.from("categories").update({ name }).eq("id", catId);
  if (error) {
    return NextResponse.json({ error: "Gagal memperbarui kategori." }, { status: 500 });
  }

  return NextResponse.json({ ok: true, message: "Kategori diperbarui." });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAdmin();
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const catId = Number(id);
  const supabase = await createServerSupabase();

  const { count } = await supabase
    .from("items")
    .select("id", { count: "exact", head: true })
    .eq("category_id", catId);

  if ((count ?? 0) > 0) {
    return NextResponse.json(
      { error: "Kategori yang masih dipakai barang tidak dapat dihapus." },
      { status: 400 }
    );
  }

  const { error } = await supabase.from("categories").delete().eq("id", catId);
  if (error) {
    return NextResponse.json({ error: "Gagal menghapus kategori." }, { status: 500 });
  }

  return NextResponse.json({ ok: true, message: "Kategori dihapus." });
}
