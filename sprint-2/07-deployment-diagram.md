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
| Komputer Developer | device | Python, Django, Git, VS Code | Tempat anggota tim menulis dan menguji kode |
| GitHub Repository | cloud | Repository `RPL-Kelompok-4` | Menyimpan kode dan dokumen, serta menjadi sumber deploy |
| Perangkat Pengguna | device | Peramban web (Chrome, Edge, Firefox) | Mengakses antarmuka BorrowMate |
| Server Aplikasi | server | Python + Django, Gunicorn / Nginx | Menjalankan logika bisnis dan menyajikan halaman |
| Server Basis Data | server | MySQL atau PostgreSQL | Menyimpan data pengguna, barang, dan peminjaman |

## 🔌 Jalur Komunikasi

| Dari | Ke | Protokol | Keterangan |
|---|---|---|---|
| Komputer Developer | GitHub | Git (HTTPS) | `git push` dan pull request |
| GitHub | Server Aplikasi | Git | `git pull` untuk memperbarui aplikasi |
| Perangkat Pengguna | Server Aplikasi | HTTP / HTTPS | Permintaan halaman dan pengiriman formulir |
| Server Aplikasi | Server Basis Data | SQL melalui ORM Django | Membaca dan menulis data |

## 📝 Catatan

> [!NOTE]
> Teknologi pada diagram mengikuti rencana proyek: Python dengan Django. Pilihan DBMS (MySQL atau PostgreSQL) dan penyedia hosting belum ditetapkan, jadi sesuaikan setelah kelompok memutuskan. Pada tahap awal, server aplikasi dan basis data boleh berjalan pada satu mesin yang sama.

- Pada lingkungan pengembangan, aplikasi dijalankan lokal dengan server bawaan Django dan basis data lokal.
- Berkas statis dan foto barang disimpan di server aplikasi. Bila perlu, dapat dipindah ke layanan penyimpanan terpisah.
- Pengguna hanya berkomunikasi dengan server aplikasi. Basis data tidak dapat diakses langsung dari perangkat pengguna.
