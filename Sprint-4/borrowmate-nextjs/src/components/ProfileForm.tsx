"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { LogOut } from "lucide-react";
import { AlertBanner } from "@/components/AlertBanner";
import type { Profile } from "@/lib/domain/types";

export function ProfileForm({ profile }: { profile: Profile }) {
  const router = useRouter();
  const [fullName, setFullName] = useState(profile.full_name);
  const [email, setEmail] = useState(profile.email);
  const [phoneNumber, setPhoneNumber] = useState(profile.phone_number);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setErrors({});
    setSuccess("");
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: fullName,
          email,
          phone_number: phoneNumber,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrors(data.errors ?? { form: data.error ?? "Gagal memperbarui profil." });
        return;
      }
      setSuccess(data.message);
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/masuk");
    router.refresh();
  }

  return (
    <div className="space-y-4">
      {success && <AlertBanner variant="success" message={success} />}
      {errors.form && <AlertBanner variant="error" message={errors.form} />}

      <form onSubmit={handleSave} className="card space-y-4 p-6" noValidate>
        <h2 className="section-title">Informasi Akun</h2>
        <div>
          <label htmlFor="full_name" className="field-label">
            Nama lengkap
          </label>
          <input
            id="full_name"
            type="text"
            className={`field-input ${errors.full_name ? "field-input-error" : ""}`}
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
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
            className="field-input bg-mist"
            value={profile.nim || "-"}
            disabled
          />
        </div>

        <div>
          <label htmlFor="email" className="field-label">
            Email
          </label>
          <input
            id="email"
            type="email"
            className={`field-input ${errors.email ? "field-input-error" : ""}`}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          {errors.email && <p className="field-error">{errors.email}</p>}
        </div>

        <div>
          <label htmlFor="phone_number" className="field-label">
            Nomor HP / WhatsApp
          </label>
          <input
            id="phone_number"
            type="tel"
            className="field-input"
            value={phoneNumber}
            onChange={(e) => setPhoneNumber(e.target.value)}
            placeholder="Contoh: 081234567890"
          />
          <p className="field-help">
            Nomor ini otomatis ditampilkan pada setiap barang yang Anda daftarkan agar peminjam
            dapat menghubungi Anda langsung.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <button type="submit" disabled={loading} className="btn btn-primary">
            {loading ? "Menyimpan..." : "Simpan perubahan"}
          </button>
          <button type="button" onClick={handleLogout} className="btn btn-warn">
            <LogOut className="h-5 w-5" aria-hidden="true" />
            Keluar
          </button>
        </div>
      </form>
    </div>
  );
}
