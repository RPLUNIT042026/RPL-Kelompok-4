import { ALLOWED_PHOTO_TYPES, MAX_PHOTO_BYTES } from "@/lib/domain/constants";
import { createAdminSupabase } from "@/lib/supabase/admin";

const BUCKET = "item-images";

export function isValidImageBuffer(buf: Uint8Array, mimeType: string): boolean {
  if (!ALLOWED_PHOTO_TYPES.includes(mimeType as (typeof ALLOWED_PHOTO_TYPES)[number])) {
    return false;
  }
  if (buf.byteLength === 0 || buf.byteLength > MAX_PHOTO_BYTES) {
    return false;
  }
  // Periksa magic bytes JPEG (FF D8 FF) dan PNG (89 50 4E 47)
  if (mimeType === "image/jpeg") {
    return buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  }
  if (mimeType === "image/png") {
    return (
      buf.length >= 4 &&
      buf[0] === 0x89 &&
      buf[1] === 0x50 &&
      buf[2] === 0x4e &&
      buf[3] === 0x47
    );
  }
  return false;
}

export async function uploadItemPhotos(
  itemId: number,
  files: File[],
  startSortOrder: number,
  hasExistingPrimary: boolean
) {
  const admin = createAdminSupabase();
  let primaryAssigned = hasExistingPrimary;

  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    const ext = file.type === "image/png" ? "png" : "jpg";
    const storagePath = `items/${itemId}/${Date.now()}-${i}.${ext}`;
    const arrayBuf = await file.arrayBuffer();
    const bytes = new Uint8Array(arrayBuf);

    const { error: uploadErr } = await admin.storage
      .from(BUCKET)
      .upload(storagePath, bytes, { contentType: file.type, upsert: false });

    if (uploadErr) {
      throw new Error(`Gagal mengunggah foto: ${uploadErr.message}`);
    }

    const { data: pub } = admin.storage.from(BUCKET).getPublicUrl(storagePath);
    const isPrimary = !primaryAssigned;
    primaryAssigned = true;

    await admin.from("item_images").insert({
      item_id: itemId,
      storage_path: storagePath,
      public_url: pub.publicUrl,
      is_primary: isPrimary,
      sort_order: startSortOrder + i + 1,
    });
  }
}

export async function deleteStoragePaths(paths: string[]) {
  if (!paths.length) return;
  const admin = createAdminSupabase();
  await admin.storage.from(BUCKET).remove(paths);
}
