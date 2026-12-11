import { ALLOWED_PHOTO_TYPES, CONDITION_CHOICES, MAX_LOAN_DAYS, MAX_PHOTO_BYTES } from "./constants";
import { diffDays, parseIsoDate, todayIsoDate } from "./dates";
import type { ItemCondition } from "./types";

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function validateRegisterInput(input: {
  full_name: string;
  nim: string;
  email: string;
  password: string;
}): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!input.full_name.trim()) errors.full_name = "Nama lengkap wajib diisi.";
  const nim = input.nim.trim();
  if (!/^\d+$/.test(nim)) errors.nim = "NIM wajib diisi dengan angka.";
  if (!isValidEmail(input.email)) errors.email = "Masukkan alamat email yang valid.";
  if (!input.password || input.password.length < 8) {
    errors.password = "Kata sandi minimal 8 karakter.";
  }
  return errors;
}

export function validateRequestDates(input: {
  start_date: string;
  end_date: string;
  purpose: string;
}): Record<string, string> {
  const errors: Record<string, string> = {};
  const start = parseIsoDate(input.start_date);
  const end = parseIsoDate(input.end_date);

  if (!start) {
    errors.start_date = "Tanggal mulai wajib diisi.";
  } else if (input.start_date < todayIsoDate()) {
    errors.start_date = "Tanggal mulai tidak boleh sebelum hari ini.";
  }

  if (!end) {
    errors.end_date = "Tanggal kembali wajib diisi.";
  }

  if (start && end) {
    const days = diffDays(input.start_date, input.end_date);
    if (days <= 0) {
      errors.end_date = "Tanggal kembali harus setelah tanggal pinjam.";
    } else if (days > MAX_LOAN_DAYS) {
      errors.end_date = `Durasi peminjaman maksimal ${MAX_LOAN_DAYS} hari.`;
    }
  }

  if (!input.purpose.trim()) {
    errors.purpose = "Tujuan penggunaan wajib diisi.";
  }
  return errors;
}

export function validateItemInput(
  input: {
    title: string;
    description: string;
    category: string;
    condition: string;
    pickup_location: string;
  },
  photoMeta: Array<{ type: string; size: number }>,
  existingCount = 0,
  deleteCount = 0
): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!input.title.trim()) errors.title = "Nama barang wajib diisi.";
  if (!input.description.trim()) errors.description = "Deskripsi wajib diisi.";
  if (!input.category.trim()) errors.category = "Pilih kategori.";
  if (!input.condition.trim()) {
    errors.condition = "Pilih kondisi barang.";
  } else if (!CONDITION_CHOICES.includes(input.condition as ItemCondition)) {
    errors.condition = "Pilih kondisi yang tersedia.";
  }
  if (!input.pickup_location.trim()) errors.pickup_location = "Lokasi pengambilan wajib diisi.";

  if (existingCount - deleteCount + photoMeta.length < 1) {
    errors.photos = "Unggah minimal 1 foto barang.";
  } else {
    const invalid = photoMeta.some(
      (f) =>
        !ALLOWED_PHOTO_TYPES.includes(f.type as (typeof ALLOWED_PHOTO_TYPES)[number]) ||
        f.size > MAX_PHOTO_BYTES
    );
    if (invalid) {
      errors.photos =
        "Format atau ukuran foto tidak sesuai. Gunakan JPG atau PNG, maksimal 2 MB per foto.";
    }
  }
  return errors;
}

export function slugifyCategory(name: string): string {
  return (
    name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s-]/g, "")
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-") || "kategori"
  );
}
