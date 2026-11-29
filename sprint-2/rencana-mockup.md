# Rencana Mockup BorrowMate

Dokumen ini merencanakan perancangan antarmuka (mockup) BorrowMate: halaman apa saja yang dirancang, bagaimana alurnya, alat dan gaya visual yang dipakai, serta tahapan pengerjaannya. Mockup visualnya dikerjakan setelah rencana ini disetujui.

| | |
|---|---|
| **Status dokumen** | Draf |
| **Platform** | Aplikasi web (desktop dan responsif untuk HP) |
| **Dasar perancangan** | Use case, activity, class, sequence, dan state machine diagram Sprint 2 |

---

## 1. Tujuan

1. Menetapkan seluruh halaman yang dibutuhkan agar semua fitur utama dapat dijalankan pengguna.
2. Menyamakan tampilan dan gaya antar anggota sebelum implementasi.
3. Menjadi acuan pembuatan template HTML pada tahap implementasi.

## 2. Alat

| Kebutuhan | Usulan | Alasan |
|---|---|---|
| Wireframe dan mockup | **Figma** (paket gratis) | Dapat dikerjakan bersama, ada prototipe klik, dan hasilnya mudah dibagikan lewat tautan |
| Alternatif | draw.io atau Canva | Jika ada anggota yang kesulitan memakai Figma |
| Dokumentasi | Markdown di repositori GitHub | Rencana dan tangkapan layar mockup tersimpan bersama kode |

Tautan berkas Figma: `[isi setelah dibuat]`

## 3. Gaya Visual[Rencana]

Tema: **cozy minimalis** dengan warna yang menenangkan, selaras dengan README repositori.

| Peran warna | Nama | Kode | Pemakaian |
|---|---|---|---|
| Teks utama | Pine | `#2E4A42` | Judul, teks, ikon |
| Aksen utama | Sage | `#9DB8AA` | Tombol utama, penanda aktif |
| Aksen kedua | Lake | `#8FB0C2` | Tautan, tombol sekunder |
| Latar | Mist | `#E6EEEA` | Latar halaman dan kartu |
| Peringatan lembut | Sand | `#F8E4D9` | Pesan bentrok, status ditolak/dibatalkan |

- **Tipografi:** judul berhuruf serif (Georgia), isi berhuruf sans-serif (Inter atau font bawaan sistem).
- **Bentuk:** sudut membulat, banyak ruang kosong, bayangan tipis, tanpa ornamen berlebihan.
- **Komponen yang dibuat sekali lalu dipakai ulang:** tombol, kolom isian, kartu barang, lencana status, tabel, notifikasi, navigasi.

### Warna lencana status transaksi

| Status | Warna | Catatan |
|---|---|---|
| Diajukan | Kuning lembut `#F9F1D2` | Menunggu keputusan pemilik |
| Disetujui | Biru kabut `#DCE7EE` | Jadwal terpesan |
| Dipinjam | Sage `#9DB8AA` | Barang sedang dipakai |
| Menunggu konfirmasi pengembalian | Lavender `#F3F0FA` | Menunggu pemilik |
| Selesai | Hijau tua `#B7D0C2` | Transaksi tuntas |
| Ditolak / Dibatalkan | Sand `#F8E4D9` | Status akhir |
| Terlambat | Tanda tambahan di samping status Dipinjam | Bukan status, dihitung otomatis |

## 4. Ukuran Layar

| Layar | Lebar kerangka | Prioritas |
|---|---|---|
| Desktop | 1280 px | Wajib untuk semua halaman |
| Mobile | 390 px | Halaman prioritas Must saja |

Tablet tidak dirancang terpisah; tata letak mengikuti desktop atau mobile.

## 5. Daftar Halaman

Prioritas: **Must** (wajib untuk alur inti), **Should** (diutamakan), **Could** (bila waktu cukup).

### Umum dan akun

| ID | Halaman | Pengguna | Elemen utama | Prioritas |
|---|---|---|---|---|
| M01 | Login | Semua | Kolom username/email dan kata sandi, tombol masuk, tautan ke registrasi | Must |
| M02 | Registrasi | Calon pengguna | Nama lengkap, NIM, email, kata sandi, tombol daftar | Must |
| M03 | Profil saya | Pengguna | Data diri, ubah profil, ringkasan ulasan | Should |

### Katalog dan peminjaman

| ID | Halaman | Pengguna | Elemen utama | Prioritas |
|---|---|---|---|---|
| M04 | Beranda / katalog | Semua | Kolom pencarian, filter kategori dan ketersediaan, kartu barang (foto, nama, kondisi, lokasi) | Must |
| M05 | Detail barang | Semua | Galeri foto, deskripsi, kondisi, lokasi pengambilan, aturan peminjaman, data pemilik, tombol Ajukan pinjam | Must |
| M06 | Form pengajuan | Peminjam | Tanggal mulai, tanggal kembali, tujuan penggunaan, pesan bentrok jadwal, tombol kirim | Must |
| M10 | Peminjaman saya | Peminjam | Daftar pengajuan dengan lencana status, filter status | Must |

### Pemilik barang

| ID | Halaman | Pengguna | Elemen utama | Prioritas |
|---|---|---|---|---|
| M07 | Barang saya | Pemilik | Daftar barang milik sendiri, status publikasi, tombol tambah, ubah, hapus | Must |
| M08 | Tambah / ubah barang | Pemilik | Nama, deskripsi, kategori, kondisi, lokasi, aturan, unggah foto (minimal 1), tombol simpan | Must |
| M09 | Permintaan masuk | Pemilik | Daftar permintaan berstatus Diajukan, data peminjam dan tanggal, tombol Setujui dan Tolak | Must |

### Transaksi bersama

| ID | Halaman | Pengguna | Elemen utama | Prioritas |
|---|---|---|---|---|
| M11 | Detail transaksi | Pemilik dan peminjam | Ringkasan barang dan tanggal, lencana status, garis waktu perubahan status, tombol aksi sesuai peran dan status | Must |
| M12 | Riwayat | Pengguna | Daftar transaksi selesai, ditolak, dibatalkan, penanda keterlambatan | Should |
| M13 | Form ulasan | Pemilik dan peminjam | Rating bintang, kolom ulasan, tombol kirim | Should |

### Administrator

| ID | Halaman | Pengguna | Elemen utama | Prioritas |
|---|---|---|---|---|
| M14 | Dashboard admin | Admin | Ringkasan jumlah pengguna, barang, dan transaksi per status | Should |
| M15 | Kelola kategori | Admin | Daftar kategori, tambah, ubah, hapus | Could |
| M16 | Moderasi akun dan barang | Admin | Daftar akun dan barang, tombol nonaktifkan | Could |

> Halaman M15 dan M16 direncanakan memakai **Django Admin** bawaan sehingga cukup digambarkan sederhana, tidak didesain ulang.

**Ringkasan:** 16 halaman: 10 Must, 4 Should, 2 Could. Kerangka mobile dibuat untuk 10 halaman Must.

## 6. Alur Navigasi

```mermaid
%%{init: {'theme':'base','themeVariables':{'fontFamily':'Georgia, serif','primaryColor':'#DDE8E2','primaryBorderColor':'#7FA391','primaryTextColor':'#2E4A42','lineColor':'#6E8F9E','secondaryColor':'#DCE7EE','tertiaryColor':'#F2F5F4'}}}%%
flowchart TD
    M02[M02 Registrasi] --> M01[M01 Login]
    M01 --> M04[M04 Katalog]

    M04 --> M05[M05 Detail barang]
    M05 --> M06[M06 Form pengajuan]
    M06 --> M10[M10 Peminjaman saya]
    M10 --> M11[M11 Detail transaksi]

    M04 --> M07[M07 Barang saya]
    M07 --> M08[M08 Tambah atau ubah barang]
    M07 --> M09[M09 Permintaan masuk]
    M09 --> M11

    M11 --> M13[M13 Form ulasan]
    M04 --> M12[M12 Riwayat]
    M04 --> M03[M03 Profil saya]

    M01 -.-> M14[M14 Dashboard admin]
    M14 --> M15[M15 Kelola kategori]
    M14 --> M16[M16 Moderasi]

    classDef adm fill:#F3F0FA,stroke:#B9AEDB,color:#2E4A42;
    class M14,M15,M16 adm;
```

### Alur pengguna yang akan dibuat prototipenya

| Alur | Urutan halaman | Mengacu pada |
|---|---|---|
| Mengajukan peminjaman | M01 → M04 → M05 → M06 → M10 | Sequence diagram "Pengajuan peminjaman dan pengecekan bentrok" |
| Memutuskan permintaan | M01 → M07 → M09 → M11 | Sequence diagram "Persetujuan oleh pemilik" |
| Mendaftarkan barang | M01 → M07 → M08 → M05 | Sequence diagram "Mendaftarkan barang" |
| Menyelesaikan peminjaman | M11 (serah-terima) → M11 (pengembalian) → M13 | State machine diagram |

## 7. Tombol Aksi di Detail Transaksi (M11)

Tombol yang tampil bergantung pada status dan peran, mengikuti state machine diagram.

| Status | Pemilik melihat | Peminjam melihat |
|---|---|---|
| Diajukan | Setujui, Tolak | Batalkan |
| Disetujui | Konfirmasi serah-terima, Batalkan | Konfirmasi serah-terima, Batalkan |
| Dipinjam | Informasi jadwal (penanda Terlambat bila lewat) | Tandai dikembalikan |
| Menunggu konfirmasi pengembalian | Konfirmasi penerimaan | Menunggu konfirmasi pemilik |
| Selesai | Beri ulasan | Beri ulasan |
| Ditolak / Dibatalkan | Tidak ada aksi | Tidak ada aksi |

## 8. Kondisi Tampilan yang Harus Digambar

Selain tampilan normal, halaman berikut perlu varian kondisi khusus:

| Halaman | Kondisi |
|---|---|
| M04 | Hasil pencarian kosong |
| M06 | Pesan jadwal bentrok, kesalahan validasi tanggal |
| M08 | Kesalahan validasi, format atau ukuran foto tidak sesuai |
| M09, M10 | Daftar kosong |
| M11 | Satu tampilan untuk tiap status (lihat bagian 7) |
| Semua | Notifikasi berhasil dan gagal |

## 9. Tahapan Pengerjaan

| Tahap | Kegiatan | Hasil | PIC |
|---|---|---|---|
| 1 | Mengumpulkan referensi tampilan (papan inspirasi) | Papan inspirasi di Figma | `[isi]` |
| 2 | Membuat panduan gaya dan komponen dasar (warna, huruf, tombol, kartu, lencana) | UI kit | `[isi]` |
| 3 | Membuat wireframe kasar halaman Must | Wireframe M01, M02, M04 sampai M11 | `[isi]` |
| 4 | Membuat mockup detail halaman Must (desktop dan mobile) | Mockup resolusi tinggi | `[isi]` |
| 5 | Membuat mockup halaman Should dan Could | Mockup M03, M12 sampai M16 | `[isi]` |
| 6 | Menghubungkan prototipe klik untuk empat alur utama | Prototipe Figma | `[isi]` |
| 7 | Ulasan oleh Product Owner dan revisi | Mockup final, tangkapan layar di repositori | `[isi]` |

Pembagian PIC ditentukan tim saat pertemuan sprint.

## 10. Kriteria Selesai

- Semua halaman Must memiliki mockup desktop, dan mobile untuk 10 halaman Must.
- Empat alur utama dapat dijalankan pada prototipe klik.
- Seluruh halaman memakai komponen dan gaya yang sama.
- Halaman M11 memiliki tampilan untuk setiap status.
- Product Owner telah meninjau, dan tangkapan layar tersimpan di `Sprint-2/mockup/` pada repositori.

## 11. Risiko

| Risiko | Mitigasi |
|---|---|
| Anggota pemula belum terbiasa dengan Figma | Sesi singkat bersama, mulai dari wireframe sederhana |
| Tampilan antar anggota tidak seragam | UI kit dibuat lebih dulu (tahap 2) dan dipakai semua orang |
| Waktu tidak cukup | Kerjakan berdasarkan prioritas: Must dulu, lalu Should dan Could |
