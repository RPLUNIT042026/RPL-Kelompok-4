import { NextResponse } from "next/server";
import { validateRegisterInput } from "@/lib/domain/validators";
import { createAdminSupabase } from "@/lib/supabase/admin";

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const fullName = String(body.full_name ?? "").trim();
  const nim = String(body.nim ?? "").trim();
  const email = String(body.email ?? "").trim().toLowerCase();
  const password = String(body.password ?? "");

  const errors = validateRegisterInput({ full_name: fullName, nim, email, password });
  const admin = createAdminSupabase();

  if (!errors.nim) {
    const { data: existingNim } = await admin
      .from("profiles")
      .select("id")
      .or(`nim.eq.${nim},username.ilike.${nim}`)
      .maybeSingle();
    if (existingNim) errors.nim = "NIM ini sudah terdaftar.";
  }

  if (!errors.email) {
    const { data: existingEmail } = await admin
      .from("profiles")
      .select("id")
      .ilike("email", email)
      .maybeSingle();
    if (existingEmail) errors.email = "Email ini sudah terdaftar.";
  }

  if (Object.keys(errors).length > 0) {
    return NextResponse.json({ errors }, { status: 400 });
  }

  const { data: created, error: authErr } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: fullName, nim },
  });

  if (authErr || !created.user) {
    return NextResponse.json(
      { errors: { form: authErr?.message ?? "Gagal mendaftarkan akun." } },
      { status: 400 }
    );
  }

  const { error: profileErr } = await admin.from("profiles").insert({
    id: created.user.id,
    email,
    username: nim,
    nim,
    full_name: fullName,
    role: "mahasiswa",
    is_active: true,
  });

  if (profileErr) {
    await admin.auth.admin.deleteUser(created.user.id);
    return NextResponse.json(
      { errors: { form: "Gagal menyimpan profil pengguna." } },
      { status: 500 }
    );
  }

  return NextResponse.json({
    ok: true,
    message: "Registrasi berhasil. Silakan masuk dengan akun Anda.",
  });
}
