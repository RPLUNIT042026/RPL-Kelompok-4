# BorrowMate (Next.js App Router + Supabase)

Aplikasi web peminjaman barang antar mahasiswa hasil migrasi penuh dari Django + SQLite (`Sprint-3`) ke **Next.js 15 (App Router, TypeScript)**, **Tailwind CSS v4**, dan **Supabase** (PostgreSQL + Auth + Storage + RLS + Atomic RPC).

## Fitur & Aturan Bisnis yang Dipertahankan
- **Autentikasi NIM / Email** (`/masuk`, `/daftar`): login menggunakan NIM atau email melalui `POST /api/auth/login`, lengkap dengan pemeriksaan akun nonaktif oleh admin (UC-02 3b).
- **Katalog & Pengajuan** (`/`, `/barang/[id]`, `/barang/[id]/ajukan`): filter kata kunci, kategori, ketersediaan; validasi BR-02 (tidak pinjam barang sendiri), BR-03 (tanggal kembali > tanggal pinjam), BR-04 (maksimal 7 hari), dan BR-05/NFR-07 (anti-bentrok atomik di PostgreSQL RPC `create_borrow_request`).
- **Manajemen Barang & Foto** (`/barang-saya`, `/barang-saya/tambah`, `/barang-saya/[id]/ubah`): unggah foto JPG/PNG maks. 2 MB dengan validasi *magic bytes* ke **Supabase Storage** (`item-images`), barang yang sudah memiliki transaksi tidak dapat dihapus (cukup disembunyikan).
- **State Machine Transaksi** (`/transaksi/[id]`): `diajukan → disetujui → dipinjam → menunggu_konfirmasi → selesai` (serta `ditolak` / `dibatalkan`) dijalankan atomik via RPC `apply_transaction_action` dengan `SELECT ... FOR UPDATE`.
- **Ulasan & Notifikasi** (`/transaksi/[id]/ulasan`, `/notifikasi`): ulasan 1–5 bintang setelah selesai (BR-07) dan notifikasi dalam aplikasi dengan penghitung belum dibaca.
- **Panel Admin** (`/admin-panel`, `/admin-panel/kategori`, `/admin-panel/moderasi`): statistik transaksi, CRUD kategori, moderasi akun & barang.
- **Kedaluwarsa Otomatis 2 Hari (BR-06)**: `POST /api/cron/expire-requests` (dilindungi `CRON_SECRET`) memanggil RPC `expire_stale_requests(2)`.

## Cara Menjalankan

### 1. Siapkan Proyek Supabase
1. Buat proyek baru di [Supabase](https://supabase.com/).
2. Buka **SQL Editor**, lalu jalankan isi berkas:
   - `supabase/migrations/0001_borrowmate_schema.sql`
   - `supabase/seed.sql` (data kategori awal)
3. Di **Authentication → Providers → Email**, pastikan Email provider aktif (konfirmasi email boleh dimatikan saat pengembangan karena registrasi API langsung menandai `email_confirm: true`).

### 2. Konfigurasi Environment
Salin `.env.example` menjadi `.env.local` dan isi kredensial dari **Supabase Project Settings → API**:

```bash
cp .env.example .env.local
```

### 3. Pasang Dependensi & Jalankan

```bash
npm install
npm run dev
```

Buka `http://localhost:3000`.

### 4. Membuat Akun Admin Pertama
1. Daftar akun lewat `/daftar` seperti biasa.
2. Jalankan SQL berikut di Supabase **SQL Editor**:

```sql
UPDATE public.profiles
SET role = 'admin'
WHERE email = 'email-admin@kampus.ac.id';
```

## Struktur Utama

```
supabase/
  migrations/0001_borrowmate_schema.sql   Skema tabel, RLS, RPC atomik, & Storage bucket
  seed.sql                              Kategori awal
src/
  middleware.ts                         Refresh sesi Supabase Auth & proteksi rute
  lib/
    domain/                             Tipe, konstanta, tanggal, state machine, validator
    supabase/                           Client browser, SSR server, dan service-role admin
    services/                           Auth helper, query bersama, & Supabase Storage helper
  app/
    api/                                Route Handlers (auth, items, transactions, notifications, admin, cron)
    ...                                 17 halaman App Router + komponen UI Tailwind v4
```
