"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { Box, Sparkles } from "lucide-react";
import { AlertBanner } from "@/components/AlertBanner";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextUrl = searchParams.get("next") || "/";
  const registered = searchParams.get("registered") === "1";

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setErrors({});
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrors(data.errors ?? { form: data.error ?? "Gagal masuk." });
        return;
      }
      router.push(nextUrl.startsWith("/") ? nextUrl : "/");
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  async function handleDemoLogin() {
    setDemoLoading(true);
    setErrors({});
    try {
      const res = await fetch("/api/auth/demo", { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setErrors({ form: data.error ?? "Gagal masuk sebagai akun demo." });
        return;
      }
      router.push("/");
      router.refresh();
    } finally {
      setDemoLoading(false);
    }
  }

  return (
    <main id="main" className="container-page flex min-h-screen items-center justify-center py-10">
      <div className="card w-full max-w-md p-6 sm:p-8">
        <div className="mb-6 flex items-center gap-2 text-pine">
          <Box className="h-7 w-7" aria-hidden="true" />
          <span className="font-serif text-2xl font-bold">BorrowMate</span>
        </div>
        <h1 className="page-title text-2xl md:text-3xl">Masuk</h1>
        <p className="muted mt-1">Gunakan NIM atau email kampus Anda.</p>

        {registered && (
          <div className="mt-4">
            <AlertBanner
              variant="success"
              message="Registrasi berhasil. Silakan masuk dengan akun Anda."
            />
          </div>
        )}

        {errors.form && (
          <div className="mt-4">
            <AlertBanner variant="error" message={errors.form} />
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
          <div>
            <label htmlFor="identifier" className="field-label">
              NIM atau Email
            </label>
            <input
              id="identifier"
              type="text"
              className={`field-input ${errors.identifier ? "field-input-error" : ""}`}
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="Contoh: 2301001001 atau nama@kampus.ac.id"
              required
            />
            {errors.identifier && <p className="field-error">{errors.identifier}</p>}
          </div>

          <div>
            <label htmlFor="password" className="field-label">
              Kata sandi
            </label>
            <input
              id="password"
              type="password"
              className={`field-input ${errors.password ? "field-input-error" : ""}`}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            {errors.password && <p className="field-error">{errors.password}</p>}
          </div>

          <button type="submit" disabled={loading || demoLoading} className="btn btn-primary btn-block">
            {loading ? "Memproses..." : "Masuk"}
          </button>
        </form>

        <div className="mt-4 border-t border-pine/15 pt-4">
          <button
            type="button"
            onClick={handleDemoLogin}
            disabled={loading || demoLoading}
            className="btn btn-sand btn-block"
          >
            <Sparkles className="h-5 w-5" aria-hidden="true" />
            {demoLoading ? "Menyiapkan akun demo..." : "Masuk sebagai Akun Demo"}
          </button>
          <p className="muted mt-2 text-center text-xs">
            Langsung coba aplikasi tanpa daftar. Akun demo otomatis terhapus saat Anda keluar.
          </p>
        </div>

        <p className="muted mt-6 text-center text-sm">
          Belum punya akun?{" "}
          <Link href="/daftar" className="font-semibold text-lake-dark underline">
            Daftar di sini
          </Link>
        </p>
      </div>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
