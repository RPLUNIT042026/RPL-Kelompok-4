import { NextResponse } from "next/server";
import { requireApiAdmin } from "@/lib/services/auth";
import { createAdminSupabase } from "@/lib/supabase/admin";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAdmin();
  if (auth.error) return auth.error;

  const { id: targetId } = await context.params;
  const admin = createAdminSupabase();
  const { data: target } = await admin
    .from("profiles")
    .select("id, role, is_active")
    .eq("id", targetId)
    .maybeSingle();

  if (!target) {
    return NextResponse.json({ error: "Pengguna tidak ditemukan." }, { status: 404 });
  }
  if (target.id === auth.profile.id || target.role === "admin") {
    return NextResponse.json(
      { error: "Akun admin tidak dapat dinonaktifkan dari halaman ini." },
      { status: 400 }
    );
  }

  const nextActive = !target.is_active;
  const { error } = await admin
    .from("profiles")
    .update({ is_active: nextActive })
    .eq("id", targetId);

  if (error) {
    return NextResponse.json({ error: "Gagal mengubah status akun." }, { status: 500 });
  }

  return NextResponse.json({
    ok: true,
    is_active: nextActive,
    message: nextActive
      ? "Akun diaktifkan."
      : "Akun dinonaktifkan. Pengguna tidak dapat masuk.",
  });
}
