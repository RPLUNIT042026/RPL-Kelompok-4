import { NextResponse } from "next/server";
import { validateItemInput } from "@/lib/domain/validators";
import { requireApiUser } from "@/lib/services/auth";
import { isValidImageBuffer, uploadItemPhotos } from "@/lib/services/item-storage";
import { createServerSupabase } from "@/lib/supabase/server";

export async function POST(request: Request) {
  const auth = await requireApiUser();
  if (auth.error) return auth.error;

  const formData = await request.formData();
  const title = String(formData.get("title") ?? "");
  const description = String(formData.get("description") ?? "");
  const categoryName = String(formData.get("category") ?? "");
  const condition = String(formData.get("condition") ?? "");
  const pickupLocation = String(formData.get("pickup_location") ?? "");
  const borrowingRules = String(formData.get("borrowing_rules") ?? "");

  const files = formData
    .getAll("photos")
    .filter((f): f is File => f instanceof File && f.size > 0);

  const errors = validateItemInput(
    {
      title,
      description,
      category: categoryName,
      condition,
      pickup_location: pickupLocation,
    },
    files.map((f) => ({ type: f.type, size: f.size })),
    0,
    0
  );

  const supabase = await createServerSupabase();
  const { data: cat } = await supabase
    .from("categories")
    .select("id")
    .eq("name", categoryName.trim())
    .maybeSingle();

  if (categoryName.trim() && !cat) {
    errors.category = "Kategori tidak ditemukan.";
  }

  if (!errors.photos) {
    for (const file of files) {
      const buf = new Uint8Array(await file.arrayBuffer());
      if (!isValidImageBuffer(buf, file.type)) {
        errors.photos =
          "Format atau ukuran foto tidak sesuai. Gunakan JPG atau PNG, maksimal 2 MB per foto.";
        break;
      }
    }
  }

  if (Object.keys(errors).length > 0 || !cat) {
    return NextResponse.json({ errors }, { status: 400 });
  }

  const { data: item, error: insertErr } = await supabase
    .from("items")
    .insert({
      owner_id: auth.profile.id,
      category_id: cat.id,
      title: title.trim(),
      description: description.trim(),
      condition: condition.trim(),
      pickup_location: pickupLocation.trim(),
      borrowing_rules: borrowingRules.trim(),
    })
    .select("id")
    .single();

  if (insertErr || !item) {
    return NextResponse.json({ error: "Gagal menyimpan barang." }, { status: 500 });
  }

  try {
    await uploadItemPhotos(item.id, files, 0, false);
  } catch (err) {
    await supabase.from("items").delete().eq("id", item.id);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Gagal mengunggah foto." },
      { status: 500 }
    );
  }

  return NextResponse.json({ ok: true, id: item.id, message: "Barang berhasil ditambahkan." });
}
