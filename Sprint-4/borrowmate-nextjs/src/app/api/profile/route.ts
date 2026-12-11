import { NextResponse } from "next/server";
import { isValidEmail } from "@/lib/domain/validators";
import { requireApiUser } from "@/lib/services/auth";
import { createAdminSupabase } from "@/lib/supabase/admin";

export async function PATCH(request: Request) {
  const auth = await requireApiUser();
  if (auth.error) return auth.error;

  const body = await request.json().catch(() => ({}));
  const fullName = String(body.full_name ?? "").trim();
  const email = String(body.email ?? "").trim().toLowerCase();
  const phoneNumber = String(body.phone_number ?? "").trim();

  const errors: Record<string, string> = {};
  if (!fullName) errors.full_name = "Nama lengkap wajib diisi.";
  if (!isValidEmail(email)) {
    errors.email = "Masukkan alamat email yang valid.";
  }

  const admin = createAdminSupabase();
  if (!errors.email && email !== auth.profile.email.toLowerCase()) {
    const { data: conflict } = await admin
      .from("profiles")
      .select("id")
      .ilike("email", email)
      .neq("id", auth.profile.id)
      .maybeSingle();
    if (conflict) errors.email = "Email ini sudah dipakai akun lain.";
  }

  if (Object.keys(errors).length > 0) {
    return NextResponse.json({ errors }, { status: 400 });
  }

  if (email !== auth.profile.email.toLowerCase()) {
    const { error: authUpdateErr } = await admin.auth.admin.updateUserById(auth.profile.id, {
      email,
    });
    if (authUpdateErr) {
      return NextResponse.json(
        { errors: { email: "Gagal memperbarui email autentikasi." } },
        { status: 400 }
      );
    }
  }

  const { error: dbErr } = await admin
    .from("profiles")
    .update({ full_name: fullName, email, phone_number: phoneNumber })
    .eq("id", auth.profile.id);

  if (dbErr) {
    return NextResponse.json({ error: "Gagal memperbarui profil." }, { status: 500 });
  }

  return NextResponse.json({ ok: true, message: "Profil berhasil diperbarui." });
}
