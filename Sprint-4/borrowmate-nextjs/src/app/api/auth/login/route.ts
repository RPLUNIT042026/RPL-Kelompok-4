import { NextResponse } from "next/server";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { createServerSupabase } from "@/lib/supabase/server";

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const identifier = String(body.identifier ?? "").trim();
  const password = String(body.password ?? "");

  const errors: Record<string, string> = {};
  if (!identifier) errors.identifier = "NIM atau email wajib diisi.";
  if (!password) errors.password = "Kata sandi wajib diisi.";
  if (Object.keys(errors).length > 0) {
    return NextResponse.json({ errors }, { status: 400 });
  }

  const admin = createAdminSupabase();
  const { data: matched } = await admin
    .from("profiles")
    .select("id, email, is_active")
    .or(`email.ilike.${identifier},nim.eq.${identifier},username.ilike.${identifier}`)
    .limit(1)
    .maybeSingle();

  if (!matched) {
    return NextResponse.json(
      { errors: { form: "NIM/email atau kata sandi tidak sesuai." } },
      { status: 401 }
    );
  }

  const supabase = await createServerSupabase();
  const { error: signInErr } = await supabase.auth.signInWithPassword({
    email: matched.email,
    password,
  });

  if (signInErr) {
    return NextResponse.json(
      { errors: { form: "NIM/email atau kata sandi tidak sesuai." } },
      { status: 401 }
    );
  }

  if (!matched.is_active) {
    await supabase.auth.signOut();
    return NextResponse.json(
      {
        errors: {
          form: "Akun Anda dinonaktifkan admin. Hubungi admin untuk mengaktifkannya.",
        },
      },
      { status: 403 }
    );
  }

  return NextResponse.json({ ok: true, message: "Selamat datang kembali di BorrowMate." });
}
