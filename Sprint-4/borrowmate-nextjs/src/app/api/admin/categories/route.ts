import { NextResponse } from "next/server";
import { slugifyCategory } from "@/lib/domain/validators";
import { requireApiAdmin } from "@/lib/services/auth";
import { createServerSupabase } from "@/lib/supabase/server";

export async function POST(request: Request) {
  const auth = await requireApiAdmin();
  if (auth.error) return auth.error;

  const body = await request.json().catch(() => ({}));
  const name = String(body.name ?? "").trim();
  const description = String(body.description ?? "").trim();

  if (!name) {
    return NextResponse.json({ errors: { name: "Nama kategori wajib diisi." } }, { status: 400 });
  }

  const supabase = await createServerSupabase();
  const { data: dup } = await supabase
    .from("categories")
    .select("id")
    .ilike("name", name)
    .maybeSingle();

  if (dup) {
    return NextResponse.json({ errors: { name: "Nama kategori sudah ada." } }, { status: 400 });
  }

  const baseSlug = slugifyCategory(name);
  let slug = baseSlug;
  let n = 2;
  while (true) {
    const { data: existingSlug } = await supabase
      .from("categories")
      .select("id")
      .eq("slug", slug)
      .maybeSingle();
    if (!existingSlug) break;
    slug = `${baseSlug}-${n++}`;
  }

  const { error } = await supabase.from("categories").insert({ name, slug, description });
  if (error) {
    return NextResponse.json({ error: "Gagal menambah kategori." }, { status: 500 });
  }

  return NextResponse.json({ ok: true, message: "Kategori ditambahkan." });
}
