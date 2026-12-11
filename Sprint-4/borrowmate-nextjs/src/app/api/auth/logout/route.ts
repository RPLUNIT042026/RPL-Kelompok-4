import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { deleteStoragePaths } from "@/lib/services/item-storage";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { createServerSupabase } from "@/lib/supabase/server";

const DEMO_DOMAIN = "@demo.borrowmate.local";

export async function POST() {
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  await supabase.auth.signOut();

  const cookieStore = await cookies();
  cookieStore.delete("bm_demo");

  if (user?.email?.endsWith(DEMO_DOMAIN)) {
    const admin = createAdminSupabase();

    // Hapus transaksi terkait akun demo terlebih dahulu (karena ON DELETE RESTRICT)
    await admin.from("transactions").delete().eq("borrower_id", user.id);

    const { data: demoItems } = await admin
      .from("items")
      .select("id, images:item_images(storage_path)")
      .eq("owner_id", user.id);

    if (demoItems && demoItems.length > 0) {
      const itemIds = demoItems.map((i) => i.id as number);
      const paths = demoItems.flatMap((i) =>
        ((i.images ?? []) as Array<{ storage_path: string }>).map((img) => img.storage_path)
      );
      await admin.from("transactions").delete().in("item_id", itemIds);
      await deleteStoragePaths(paths);
    }

    await admin.auth.admin.deleteUser(user.id);
  }

  return NextResponse.json({ ok: true, message: "Anda sudah keluar." });
}
