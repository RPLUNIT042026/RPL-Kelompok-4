<div align="center">

# 🚀 Deployment Diagram

![Sprint](https://img.shields.io/badge/SPRINT-2-0F766E?style=flat-square)
![Dokumen](https://img.shields.io/badge/DOKUMEN-07-F59E0B?style=flat-square)

[⬅️ Kembali ke README](../README.md)

</div>

---

Deployment diagram menunjukkan bagaimana BorrowMate dipasang pada perangkat keras dan lingkungan perangkat lunak, serta jalur komunikasi antar komponen. Diagram ini juga memuat alur pengembangan dari komputer developer ke GitHub hingga ke server.

## 🗺️ Diagram

<div align="center">
  <img src="../assets/deployment-diagram.svg" alt="Deployment Diagram BorrowMate" width="100%"/>
</div>

## 🧩 Penjelasan Node

| Node | Jenis | Isi | Fungsi |
|---|---|---|---|
| Komputer Developer | device | Node.js, Next.js, Git, VS Code | Tempat anggota tim menulis dan menguji kode |
| GitHub Repository | cloud | Repository `RPL-Kelompok-4` | Menyimpan kode dan dokumen, serta menjadi sumber deploy |
| Perangkat Pengguna | device | Peramban web (Chrome, Edge, Firefox) | Mengakses antarmuka BorrowMate |
| Server Aplikasi | cloud | Next.js 15 (App Router) di Vercel | Menjalankan API Route Handlers dan menyajikan halaman SSR/Client |
| Layanan Basis Data & Auth | cloud | Supabase (PostgreSQL, Auth, Storage) | Menyimpan data pengguna, barang, transaksi, autentikasi, dan foto barang |

## 🔌 Jalur Komunikasi

| Dari | Ke | Protokol | Keterangan |
|---|---|---|---|
| Komputer Developer | GitHub | Git (HTTPS) | `git push` dan pull request |
| GitHub | Server Aplikasi (Vercel) | Git Webhook | Deploy otomatis setiap `git push` |
| Perangkat Pengguna | Server Aplikasi | HTTP / HTTPS | Permintaan halaman dan pengiriman formulir |
| Server Aplikasi | Supabase | HTTPS (Supabase JS/SSR SDK & RPC PostgreSQL) | Membaca/menulis data, autentikasi, dan unggah foto ke Storage |

## 📝 Catatan

> [!NOTE]
> Teknologi telah disesuaikan dengan implementasi Sprint 3: **Next.js 15 (Vercel)** untuk frontend & backend API, serta **Supabase (PostgreSQL, Auth, Storage)** untuk basis data dan penyimpanan foto.

- Pada lingkungan pengembangan, aplikasi dijalankan lokal dengan `npm run dev` (`http://localhost:3000`) yang terhubung ke proyek Supabase.
- Foto barang disimpan terpisah di **Supabase Storage** (*bucket* `item-images`).
- Pengguna hanya berkomunikasi dengan server aplikasi. Basis data tidak dapat diakses langsung dari perangkat pengguna.
