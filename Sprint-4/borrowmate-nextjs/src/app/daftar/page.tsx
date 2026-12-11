"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Box } from "lucide-react";
import { AlertBanner } from "@/components/AlertBanner";

export default function RegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState({ full_name: "", nim: "", email: "", password: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setErrors({});
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrors(data.errors ?? { form: data.error ?? "Gagal mendaftar." });
        return;
      }
      router.push("/masuk?registered=1");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main id="main" className="container-page flex min-h-screen items-center justify-center py-10">
      <div className="card w-full max-w-md p-6 sm:p-8">
        <div className="mb-6 flex items-center gap-2 text-pine">
          <Box className="h-7 w-7" aria-hidden="true" />
          <span className="font-serif text-2xl font-bold">BorrowMate</span>
        </div>
        <h1 className="page-title text-2xl md:text-3xl">Daftar Akun</h1>
        <p className="muted mt-1">Buat akun mahasiswa untuk meminjam dan meminjamkan barang.</p>

        {errors.form && (
          <div className="mt-4">
            <AlertBanner variant="error" message={errors.form} />
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
          <div>
            <label htmlFor="full_name" className="field-label">
              Nama lengkap
            </label>
            <input
              id="full_name"
              type="text"
              className={`field-input ${errors.full_name ? "field-input-error" : ""}`}
              value={form.full_name}
              onChange={(e) => setForm({ ...form, full_name: e.target.value })}
              required
            />
            {errors.full_name && <p className="field-error">{errors.full_name}</p>}
          </div>

          <div>
            <label htmlFor="nim" className="field-label">
              NIM
            </label>
            <input
              id="nim"
              type="text"
              inputMode="numeric"
              className={`field-input ${errors.nim ? "field-input-error" : ""}`}
              value={form.nim}
              onChange={(e) => setForm({ ...form, nim: e.target.value })}
              required
            />
            {errors.nim && <p className="field-error">{errors.nim}</p>}
          </div>

          <div>
            <label htmlFor="email" className="field-label">
              Email
            </label>
            <input
              id="email"
              type="email"
              className={`field-input ${errors.email ? "field-input-error" : ""}`}
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              required
            />
            {errors.email && <p className="field-error">{errors.email}</p>}
          </div>

          <div>
            <label htmlFor="password" className="field-label">
              Kata sandi
            </label>
            <input
              id="password"
              type="password"
              className={`field-input ${errors.password ? "field-input-error" : ""}`}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              required
            />
            <p className="field-help">Minimal 8 karakter.</p>
            {errors.password && <p className="field-error">{errors.password}</p>}
          </div>

          <button type="submit" disabled={loading} className="btn btn-primary btn-block">
            {loading ? "Mendaftarkan..." : "Daftar"}
          </button>
        </form>

        <p className="muted mt-6 text-center text-sm">
          Sudah punya akun?{" "}
          <Link href="/masuk" className="font-semibold text-lake-dark underline">
            Masuk
          </Link>
        </p>
      </div>
    </main>
  );
}
