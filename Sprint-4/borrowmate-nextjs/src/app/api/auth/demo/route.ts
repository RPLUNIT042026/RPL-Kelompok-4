import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { createAdminSupabase } from "@/lib/supabase/admin";

export async function POST() {
  const admin = createAdminSupabase();
  const suffix = `${Date.now()}${Math.floor(100 + Math.random() * 900)}`;
  const email = `demo-${suffix}@demo.borrowmate.local`;
  const nim = `99${suffix.slice(-8)}`;
  const password = `Demo-${crypto.randomUUID()}`;

  const { data: created, error: createErr } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: "Mahasiswa Demo", nim, is_demo: true },
  });

  if (createErr || !created.user) {
    return NextResponse.json(
      { error: "Gagal membuat akun demo sementara." },
      { status: 500 }
    );
  }

  const { error: profileErr } = await admin.from("profiles").insert({
    id: created.user.id,
    email,
    username: nim,
    nim,
    full_name: "Mahasiswa Demo",
    role: "mahasiswa",
    is_active: true,
  });

  if (profileErr) {
    await admin.auth.admin.deleteUser(created.user.id);
    return NextResponse.json(
      { error: "Gagal menyiapkan profil akun demo." },
      { status: 500 }
    );
  }

  const cookieStore = await cookies();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet: { name: string; value: string; options: CookieOptions }[]) {
          cookiesToSet.forEach(({ name, value, options }) => {
            // Hapus maxAge & expires agar sesi otomatis hilang saat browser ditutup
            const { maxAge: _m, expires: _e, ...sessionOptions } = options ?? {};
            cookieStore.set(name, value, sessionOptions);
          });
        },
      },
    }
  );

  const { error: signInErr } = await supabase.auth.signInWithPassword({ email, password });
  if (signInErr) {
    await admin.auth.admin.deleteUser(created.user.id);
    return NextResponse.json({ error: "Gagal masuk ke akun demo." }, { status: 500 });
  }

  cookieStore.set("bm_demo", "1", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
  });

  return NextResponse.json({ ok: true, message: "Masuk sebagai Akun Demo." });
}
