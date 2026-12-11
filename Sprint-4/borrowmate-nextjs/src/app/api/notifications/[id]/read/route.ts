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
  const notifId = Number(id);
  const supabase = await createServerSupabase();

  const { data: notif } = await supabase
    .from("notifications")
    .select("id, url, is_read")
    .eq("id", notifId)
    .eq("recipient_id", auth.profile.id)
    .maybeSingle();

  if (!notif) {
    return NextResponse.json({ error: "Notifikasi tidak ditemukan." }, { status: 404 });
  }

  if (!notif.is_read) {
    await supabase.from("notifications").update({ is_read: true }).eq("id", notifId);
  }

  return NextResponse.json({ ok: true, url: notif.url || "/notifikasi" });
}
