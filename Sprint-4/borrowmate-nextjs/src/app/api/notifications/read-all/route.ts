import { NextResponse } from "next/server";
import { requireApiUser } from "@/lib/services/auth";
import { createServerSupabase } from "@/lib/supabase/server";

export async function POST() {
  const auth = await requireApiUser();
  if (auth.error) return auth.error;

  const supabase = await createServerSupabase();
  await supabase
    .from("notifications")
    .update({ is_read: true })
    .eq("recipient_id", auth.profile.id)
    .eq("is_read", false);

  return NextResponse.json({
    ok: true,
    message: "Semua notifikasi ditandai sudah dibaca.",
  });
}
