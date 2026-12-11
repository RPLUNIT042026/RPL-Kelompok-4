import { NextResponse } from "next/server";
import { validateItemInput } from "@/lib/domain/validators";
import { requireApiUser } from "@/lib/services/auth";
import {
  deleteStoragePaths,
  isValidImageBuffer,
  uploadItemPhotos,
} from "@/lib/services/item-storage";
import { createServerSupabase } from "@/lib/supabase/server";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiUser();
  if (auth.error) return auth.error;

  const { id } = await context.params;
  const itemId = Number(id);
  const supabase = await createServerSupabase();

  const { data: item } = await supabase
    .from("items")
    .select("id, owner_id, images:item_images(id, storage_path, is_primary, sort_order)")
    .eq("id", itemId)
    .eq("owner_id", auth.profile.id)
    .maybeSingle();

  if (!item) {
    return NextResponse.json({ error: "Barang tidak ditemukan." }, { status: 404 });
  }

  const formData = await request.formData();
  const title = String(formData.get("title") ?? "");
  const description = String(formData.get("description") ?? "");
  const categoryName = String(formData.get("category") ?? "");
  const condition = String(formData.get("condition") ?? "");
  const pickupLocation = String(formData.get("pickup_location") ?? "");
  const borrowingRules = String(formData.get("borrowing_rules") ?? "");
  const deleteIds = formData
    .getAll("delete_photo")
    .map((v) => Number(v))
    .filter((n) => Number.isInteger(n) && n > 0);

  const files = formData
    .getAll("photos")
    .filter((f): f is File => f instanceof File && f.size > 0);

  const existingImages = (item.images ?? []) as Array<{
    id: number;
    storage_path: string;
    is_primary: boolean;
    sort_order: number;
  }>;
  const toDelete = existingImages.filter((img) => deleteIds.includes(img.id));

  const errors = validateItemInput(
    {
      title,
      description,
      category: categoryName,
      condition,
      pickup_location: pickupLocation,
    },
    files.map((f) => ({ type: f.type, size: f.size })),
    existingImages.length,
    toDelete.length
  );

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

  const { error: updateErr } = await supabase
    .from("items")
    .update({
      category_id: cat.id,
      title: title.trim(),
      description: description.trim(),
      condition: condition.trim(),
      pickup_location: pickupLocation.trim(),
      borrowing_rules: borrowingRules.trim(),
    })
    .eq("id", itemId);

  if (updateErr) {
    return NextResponse.json({ error: "Gagal memperbarui barang." }, { status: 500 });
  }

  if (toDelete.length > 0) {
    await supabase
      .from("item_images")
      .delete()
      .in(
        "id",
        toDelete.map((d) => d.id)
      );
    await deleteStoragePaths(toDelete.map((d) => d.storage_path));
  }

  const remaining = existingImages.filter((img) => !deleteIds.includes(img.id));
  const hasPrimary = remaining.some((img) => img.is_primary);
  const maxSort = remaining.reduce((m, img) => Math.max(m, img.sort_order), 0);

  if (files.length > 0) {
    await uploadItemPhotos(itemId, files, maxSort, hasPrimary);
  } else if (!hasPrimary && remaining.length > 0) {
    await supabase.from("item_images").update({ is_primary: true }).eq("id", remaining[0].id);
  }

  return NextResponse.json({ ok: true, message: "Barang berhasil diperbarui." });
}

export async function DELETE(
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
    .select("id, owner_id, images:item_images(storage_path)")
    .eq("id", itemId)
    .eq("owner_id", auth.profile.id)
    .maybeSingle();

  if (!item) {
    return NextResponse.json({ error: "Barang tidak ditemukan." }, { status: 404 });
  }

  const { count } = await supabase
    .from("transactions")
    .select("id", { count: "exact", head: true })
    .eq("item_id", itemId);

  if ((count ?? 0) > 0) {
    return NextResponse.json(
      { error: "Barang yang punya transaksi tidak dapat dihapus. Sembunyikan saja dari katalog." },
      { status: 400 }
    );
  }

  const paths = ((item.images ?? []) as Array<{ storage_path: string }>).map((i) => i.storage_path);
  const { error: delErr } = await supabase.from("items").delete().eq("id", itemId);
  if (delErr) {
    return NextResponse.json({ error: "Gagal menghapus barang." }, { status: 500 });
  }

  await deleteStoragePaths(paths);
  return NextResponse.json({ ok: true, message: "Barang dihapus." });
}
