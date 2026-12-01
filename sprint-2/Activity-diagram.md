<div align="center">

# 🔄 Activity Diagram (Wajib)

![Sprint](https://img.shields.io/badge/SPRINT-2-0F766E?style=flat-square)

[⬅️ Kembali ke README](../README.md)

</div>

---

Activity diagram menggambarkan alur aktivitas setiap use case. Diagram disusun **per use case** dengan notasi UML baku dan **swimlane** untuk setiap pelaku (Peminjam, Pemilik, Calon Pengguna), **Sistem**, dan **Database**.

> [!NOTE]
> Cakupan saat ini adalah **9 use case berprioritas Must**: UC-01, 02, 04, 05, 06, 08, 10, 11, dan 13. Use case Should dan Could (UC-03, 07, 09, 12, 14, 15, 16) dapat ditambahkan menyusul.
>
> Diagram dibuat dengan **PlantUML** (Mermaid tidak mendukung fork/join dan simbol activity diagram yang baku). Kode sumber ada di bagian terlipat tiap diagram dan di folder `activity-diagram/puml/`. Gambar diekspor ke `../assets/activity-diagram/`.

## 📑 Daftar Diagram

| Diagram | Use case | Swimlane | Kebutuhan terkait |
|---|---|---|---|
| [UC-01](#uc-01--registrasi) | Registrasi | Calon Pengguna, Sistem, Database | FR-01, BR-01, NFR-01 |
| [UC-02](#uc-02--login) | Login | Pengguna, Sistem, Database | FR-02, NFR-01, NFR-02 |
| [UC-04](#uc-04--cari-barang) | Cari Barang | Peminjam, Sistem, Database | FR-04, FR-05 (extend UC-16 untuk FR-06) |
| [UC-05](#uc-05--lihat-detail-barang) | Lihat Detail Barang | Peminjam, Sistem, Database | FR-07, BR-02 |
| [UC-06](#uc-06--ajukan-peminjaman) | Ajukan Peminjaman | Peminjam, Sistem, Database, Pemilik | FR-08, BR-03, BR-04, BR-05, NFR-07 |
| [UC-08](#uc-08--lihat-riwayat-peminjaman) | Lihat Riwayat Peminjaman | Pengguna (Peminjam atau Pemilik), Sistem, Database | FR-10 |
| [UC-10](#uc-10--kelola-barang) | Kelola Barang | Pemilik, Sistem, Database | FR-11 |
| [UC-11](#uc-11--setujui-atau-tolak-permintaan) | Setujui atau Tolak Permintaan | Pemilik, Sistem, Database, Peminjam | FR-12, BR-05 |
| [UC-13](#uc-13--konfirmasi-pengembalian) | Konfirmasi Pengembalian | Pemilik, Sistem, Database | FR-14 |

## UC-01 · Registrasi

Calon pengguna mengisi data registrasi. Sistem memvalidasi isian dan NIM, database memeriksa keunikan NIM dan email, lalu akun disimpan dengan kata sandi ter-hash.

**Swimlane:** Calon Pengguna, Sistem, Database  
**Kebutuhan terkait:** FR-01, BR-01, NFR-01

<div align="center">
  <img src="../assets/activity-diagram/UC-01-registrasi.png" alt="Activity Diagram UC-01 Registrasi" width="100%"/>
</div>

**Penjelasan alur**

1. Calon pengguna membuka halaman registrasi dan sistem menampilkan formulir.
2. Calon pengguna mengisi nama lengkap, NIM, email, dan kata sandi, lalu menekan Daftar.
3. Sistem memvalidasi format isian dan NIM; database memeriksa NIM dan email belum terdaftar.
4. Jika tidak valid atau sudah terdaftar, sistem menampilkan pesan kesalahan dan alur kembali ke pengisian (decision dengan guard ya/tidak).
5. Jika valid, sistem mengubah kata sandi menjadi hash dan database menyimpan akun.
6. Sistem menampilkan pesan berhasil dan mengarahkan ke halaman login.

<details>
<summary>Kode PlantUML UC-01</summary>

```plantuml
@startuml UC-01-registrasi
title Activity Diagram UC-01 Registrasi
skinparam shadowing false
skinparam defaultFontName Arial
skinparam ArrowColor #333333
skinparam ActivityBorderColor #333333
skinparam ActivityBackgroundColor #E8F1FA
skinparam ActivityDiamondBorderColor #333333
skinparam ActivityDiamondBackgroundColor #E8F1FA
skinparam ActivityBarColor #000000
skinparam swimlaneBorderColor #333333
skinparam swimlaneBorderThickness 1.5
|Calon Pengguna|
start
:Membuka halaman registrasi;
|Sistem|
:Menampilkan formulir registrasi;
repeat
  |Calon Pengguna|
  :Mengisi nama lengkap, NIM, email, dan kata sandi;
  :Menekan tombol Daftar;
  |Sistem|
  :Memvalidasi format isian dan NIM;
  |Database|
  :Memeriksa NIM dan email belum terdaftar;
  |Sistem|
backward :Menampilkan pesan kesalahan pada isian;
repeat while (Isian tidak valid atau sudah terdaftar?) is (ya) not (tidak)
:Mengubah kata sandi menjadi hash;
|Database|
:Menyimpan akun pengguna baru;
|Sistem|
:Menampilkan pesan registrasi berhasil;
:Mengarahkan ke halaman login;
|Calon Pengguna|
:Melihat halaman login;
stop
@enduml
```

</details>

## UC-02 · Login

Pengguna masuk dengan NIM atau email dan kata sandi. Akun yang dinonaktifkan admin ditolak (alur alternatif 3b).

**Swimlane:** Pengguna, Sistem, Database  
**Kebutuhan terkait:** FR-02, NFR-01, NFR-02

<div align="center">
  <img src="../assets/activity-diagram/UC-02-login.png" alt="Activity Diagram UC-02 Login" width="100%"/>
</div>

**Penjelasan alur**

1. Pengguna membuka halaman login dan sistem menampilkan formulir.
2. Pengguna mengisi NIM atau email dan kata sandi, lalu menekan Masuk.
3. Sistem memvalidasi isian; database mencocokkan akun dan hash kata sandi.
4. Jika data tidak cocok, sistem menampilkan pesan dan pengguna mencoba lagi (alur 3a).
5. Jika akun dinonaktifkan, sistem menolak login dan menampilkan pemberitahuan (alur 3b).
6. Jika akun aktif, sistem membuat sesi dan menampilkan halaman utama.

<details>
<summary>Kode PlantUML UC-02</summary>

```plantuml
@startuml UC-02-login
title Activity Diagram UC-02 Login
skinparam shadowing false
skinparam defaultFontName Arial
skinparam ArrowColor #333333
skinparam ActivityBorderColor #333333
skinparam ActivityBackgroundColor #E8F1FA
skinparam ActivityDiamondBorderColor #333333
skinparam ActivityDiamondBackgroundColor #E8F1FA
skinparam ActivityBarColor #000000
skinparam swimlaneBorderColor #333333
skinparam swimlaneBorderThickness 1.5
|Pengguna|
start
:Membuka halaman login;
|Sistem|
:Menampilkan formulir login;
repeat
  |Pengguna|
  :Mengisi NIM atau email dan kata sandi;
  :Menekan tombol Masuk;
  |Sistem|
  :Memvalidasi isian;
  |Database|
  :Mencari akun dan mencocokkan hash kata sandi;
  |Sistem|
backward :Menampilkan pesan data salah;
repeat while (Data tidak cocok?) is (ya) not (tidak)
if (Akun dinonaktifkan admin?) then (ya)
  :Menolak login;
  :Menampilkan pemberitahuan akun dinonaktifkan;
else (tidak)
  :Membuat sesi pengguna;
  :Menampilkan halaman utama;
endif
|Pengguna|
:Melihat hasil login;
stop
@enduml
```

</details>

## UC-04 · Cari Barang

Peminjam melihat daftar barang tersedia dan mencari dengan kata kunci. Penyaringan kategori digambarkan sebagai cabang opsional (extend UC-16).

**Swimlane:** Peminjam, Sistem, Database  
**Kebutuhan terkait:** FR-04, FR-05 (extend UC-16 untuk FR-06)

<div align="center">
  <img src="../assets/activity-diagram/UC-04-cari-barang.png" alt="Activity Diagram UC-04 Cari Barang" width="100%"/>
</div>

**Penjelasan alur**

1. Peminjam membuka katalog; sistem dan database menyiapkan daftar barang berstatus Tersedia.
2. Peminjam memasukkan kata kunci; database mencari barang yang cocok.
3. Jika ada hasil, sistem menampilkan daftar; jika tidak, sistem menampilkan pesan barang tidak ditemukan.
4. Secara opsional peminjam memilih kategori; sistem memperbarui daftar hasil (extend UC-16).
5. Peminjam melihat hasil pencarian.

<details>
<summary>Kode PlantUML UC-04</summary>

```plantuml
@startuml UC-04-cari-barang
title Activity Diagram UC-04 Cari Barang
skinparam shadowing false
skinparam defaultFontName Arial
skinparam ArrowColor #333333
skinparam ActivityBorderColor #333333
skinparam ActivityBackgroundColor #E8F1FA
skinparam ActivityDiamondBorderColor #333333
skinparam ActivityDiamondBackgroundColor #E8F1FA
skinparam ActivityBarColor #000000
skinparam swimlaneBorderColor #333333
skinparam swimlaneBorderThickness 1.5
|Peminjam|
start
:Membuka halaman katalog;
|Sistem|
:Meminta daftar barang tersedia;
|Database|
:Mengambil barang berstatus Tersedia;
|Sistem|
:Menampilkan daftar barang;
|Peminjam|
:Memasukkan kata kunci pencarian;
|Sistem|
:Mengirim kueri pencarian;
|Database|
:Mencari barang berdasarkan kata kunci;
|Sistem|
if (Ada barang yang cocok?) then (ya)
  :Menampilkan daftar hasil pencarian;
else (tidak)
  :Menampilkan pesan barang tidak ditemukan;
endif
|Peminjam|
if (Menyaring berdasarkan kategori?) then (ya)
  :Memilih kategori;
  note right: extend UC-16 Filter Kategori
  |Sistem|
  :Meneruskan kategori terpilih;
  |Database|
  :Mengambil barang pada kategori tersebut;
  |Sistem|
  :Memperbarui daftar hasil;
  |Peminjam|
else (tidak)
endif
:Melihat hasil pencarian;
stop
@enduml
```

</details>

## UC-05 · Lihat Detail Barang

Peminjam membuka detail barang. Tombol Ajukan Pinjam disembunyikan jika peminjam adalah pemilik barang (BR-02).

**Swimlane:** Peminjam, Sistem, Database  
**Kebutuhan terkait:** FR-07, BR-02

<div align="center">
  <img src="../assets/activity-diagram/UC-05-lihat-detail-barang.png" alt="Activity Diagram UC-05 Lihat Detail Barang" width="100%"/>
</div>

**Penjelasan alur**

1. Peminjam memilih barang dari katalog.
2. Sistem meminta data barang; database mengambil data barang, foto, dan pemilik.
3. Jika barang ditemukan, sistem menampilkan foto, kondisi, lokasi, aturan, dan data pemilik.
4. Jika peminjam adalah pemilik, tombol Ajukan Pinjam disembunyikan; jika bukan, tombol ditampilkan.
5. Jika barang tidak ditemukan, sistem menampilkan pesan barang tidak tersedia.

<details>
<summary>Kode PlantUML UC-05</summary>

```plantuml
@startuml UC-05-lihat-detail-barang
title Activity Diagram UC-05 Lihat Detail Barang
skinparam shadowing false
skinparam defaultFontName Arial
skinparam ArrowColor #333333
skinparam ActivityBorderColor #333333
skinparam ActivityBackgroundColor #E8F1FA
skinparam ActivityDiamondBorderColor #333333
skinparam ActivityDiamondBackgroundColor #E8F1FA
skinparam ActivityBarColor #000000
skinparam swimlaneBorderColor #333333
skinparam swimlaneBorderThickness 1.5
|Peminjam|
start
:Memilih barang dari katalog;
|Sistem|
:Meminta data detail barang;
|Database|
:Mengambil data barang, foto, dan pemilik;
|Sistem|
if (Barang ditemukan?) then (ya)
  :Menampilkan foto, kondisi, lokasi, aturan, dan data pemilik;
  if (Peminjam adalah pemilik barang?) then (ya)
    :Menyembunyikan tombol Ajukan Pinjam;
  else (tidak)
    :Menampilkan tombol Ajukan Pinjam;
  endif
else (tidak)
  :Menampilkan pesan barang tidak tersedia;
endif
|Peminjam|
:Membaca informasi yang ditampilkan;
stop
@enduml
```

</details>

## UC-06 · Ajukan Peminjaman

Peminjam mengisi tanggal pinjam dan kembali. Sistem memvalidasi tanggal dan memeriksa bentrok jadwal; pengajuan tersimpan berstatus Diajukan. Konfirmasi ke peminjam dan pemberitahuan ke pemilik berjalan paralel (fork/join).

**Swimlane:** Peminjam, Sistem, Database, Pemilik  
**Kebutuhan terkait:** FR-08, BR-03, BR-04, BR-05, NFR-07

<div align="center">
  <img src="../assets/activity-diagram/UC-06-ajukan-peminjaman.png" alt="Activity Diagram UC-06 Ajukan Peminjaman" width="100%"/>
</div>

**Penjelasan alur**

1. Peminjam membuka detail barang, memilih Ajukan Pinjam; sistem menampilkan formulir.
2. Peminjam mengisi tanggal pinjam, tanggal kembali, dan catatan, lalu mengirim.
3. Sistem memvalidasi tanggal (kembali setelah pinjam, maksimal 7 hari); database memeriksa bentrok jadwal.
4. Jika tanggal tidak valid atau jadwal bentrok, sistem menampilkan pesan dan peminjam memperbaiki isian (alur 4a dan 4b).
5. Database menyimpan pengajuan berstatus Diajukan.
6. Secara paralel, sistem menampilkan konfirmasi ke peminjam dan mengirim pemberitahuan ke pemilik.

<details>
<summary>Kode PlantUML UC-06</summary>

```plantuml
@startuml UC-06-ajukan-peminjaman
title Activity Diagram UC-06 Ajukan Peminjaman
skinparam shadowing false
skinparam defaultFontName Arial
skinparam ArrowColor #333333
skinparam ActivityBorderColor #333333
skinparam ActivityBackgroundColor #E8F1FA
skinparam ActivityDiamondBorderColor #333333
skinparam ActivityDiamondBackgroundColor #E8F1FA
skinparam ActivityBarColor #000000
skinparam swimlaneBorderColor #333333
skinparam swimlaneBorderThickness 1.5
|Peminjam|
start
:Membuka detail barang;
:Memilih Ajukan Pinjam;
|Sistem|
:Menampilkan formulir pengajuan;
repeat
  |Peminjam|
  :Mengisi tanggal pinjam, tanggal kembali, dan catatan;
  :Mengirim formulir;
  |Sistem|
  :Memvalidasi tanggal (kembali setelah pinjam, maksimal 7 hari);
  |Database|
  :Memeriksa bentrok jadwal pada periode yang diminta;
  |Sistem|
backward :Menampilkan pesan tanggal tidak valid atau jadwal bentrok;
repeat while (Tanggal tidak valid atau jadwal bentrok?) is (ya) not (tidak)
|Database|
:Menyimpan pengajuan dengan status Diajukan;
|Sistem|
fork
  :Menampilkan konfirmasi pengajuan;
  |Peminjam|
  :Melihat status Diajukan;
fork again
  |Sistem|
  :Mengirim pemberitahuan pengajuan;
  |Pemilik|
  :Menerima pemberitahuan pengajuan;
end fork
stop
@enduml
```

</details>

## UC-08 · Lihat Riwayat Peminjaman

Pengguna melihat daftar transaksi beserta statusnya dan dapat membuka detail dengan garis waktu perubahan status.

**Swimlane:** Pengguna (Peminjam atau Pemilik), Sistem, Database  
**Kebutuhan terkait:** FR-10

<div align="center">
  <img src="../assets/activity-diagram/UC-08-lihat-riwayat.png" alt="Activity Diagram UC-08 Lihat Riwayat Peminjaman" width="100%"/>
</div>

**Penjelasan alur**

1. Pengguna membuka halaman riwayat; database mengambil transaksi sebagai peminjam atau pemilik.
2. Jika ada transaksi, sistem menampilkan daftar dengan lencana status; jika tidak, sistem menampilkan pesan daftar kosong.
3. Pengguna dapat membuka salah satu transaksi; sistem menampilkan detail dan garis waktu status.
4. Pengguna melihat informasi yang ditampilkan.

<details>
<summary>Kode PlantUML UC-08</summary>

```plantuml
@startuml UC-08-lihat-riwayat
title Activity Diagram UC-08 Lihat Riwayat Peminjaman
skinparam shadowing false
skinparam defaultFontName Arial
skinparam ArrowColor #333333
skinparam ActivityBorderColor #333333
skinparam ActivityBackgroundColor #E8F1FA
skinparam ActivityDiamondBorderColor #333333
skinparam ActivityDiamondBackgroundColor #E8F1FA
skinparam ActivityBarColor #000000
skinparam swimlaneBorderColor #333333
skinparam swimlaneBorderThickness 1.5
|Pengguna|
start
:Membuka halaman riwayat peminjaman;
|Sistem|
:Meminta transaksi milik pengguna;
|Database|
:Mengambil transaksi sebagai peminjam atau pemilik beserta status;
|Sistem|
if (Ada transaksi?) then (ya)
  :Menampilkan daftar transaksi dengan lencana status;
  |Pengguna|
  if (Membuka salah satu transaksi?) then (ya)
    :Memilih transaksi;
    |Sistem|
    :Meminta detail transaksi;
    |Database|
    :Mengambil riwayat perubahan status;
    |Sistem|
    :Menampilkan detail dan garis waktu status;
    |Pengguna|
  else (tidak)
  endif
else (tidak)
  :Menampilkan pesan daftar kosong;
endif
:Melihat informasi yang ditampilkan;
stop
@enduml
```

</details>

## UC-10 · Kelola Barang

Pemilik menambah, mengubah, atau menghapus barang. Tambah dan ubah memakai formulir yang sama dengan validasi; hapus ditolak bila barang sedang dipinjam.

**Swimlane:** Pemilik, Sistem, Database  
**Kebutuhan terkait:** FR-11

<div align="center">
  <img src="../assets/activity-diagram/UC-10-kelola-barang.png" alt="Activity Diagram UC-10 Kelola Barang" width="100%"/>
</div>

**Penjelasan alur**

1. Pemilik membuka Barang saya dan memilih aksi (decision tiga arah: tambah atau ubah, hapus).
2. Tambah atau ubah: pemilik mengisi data dan foto; sistem memvalidasi kelengkapan serta format dan ukuran foto; bila gagal, kolom ditandai dan pemilik memperbaiki (alur 4a dan 4b).
3. Database menyimpan data dan foto; sistem menampilkan barang pada daftar milik pemilik.
4. Hapus: database memeriksa apakah barang sedang dipinjam. Jika ya, penghapusan ditolak; jika tidak, barang dan fotonya dihapus.

<details>
<summary>Kode PlantUML UC-10</summary>

```plantuml
@startuml UC-10-kelola-barang
title Activity Diagram UC-10 Kelola Barang
skinparam shadowing false
skinparam defaultFontName Arial
skinparam ArrowColor #333333
skinparam ActivityBorderColor #333333
skinparam ActivityBackgroundColor #E8F1FA
skinparam ActivityDiamondBorderColor #333333
skinparam ActivityDiamondBackgroundColor #E8F1FA
skinparam ActivityBarColor #000000
skinparam swimlaneBorderColor #333333
skinparam swimlaneBorderThickness 1.5
|Pemilik|
start
:Membuka halaman Barang saya;
|Sistem|
:Menampilkan daftar barang milik pemilik;
|Pemilik|
:Memilih aksi kelola barang;
switch (Aksi yang dipilih?)
case (Tambah atau ubah)
  |Sistem|
  :Menampilkan formulir barang;
  repeat
    |Pemilik|
    :Mengisi nama, kategori, deskripsi, kondisi, lokasi, aturan, dan foto;
    :Menyimpan data;
    |Sistem|
    :Memvalidasi kelengkapan data serta format dan ukuran foto;
  backward :Menandai kolom yang kurang dan menolak foto tidak sesuai;
  repeat while (Data belum lengkap atau foto tidak sesuai?) is (ya) not (tidak)
  |Database|
  :Menyimpan data barang dan foto;
  |Sistem|
  :Menampilkan barang pada daftar milik pemilik;
case (Hapus)
  |Pemilik|
  :Memilih Hapus dan mengonfirmasi;
  |Sistem|
  :Meminta status peminjaman barang;
  |Database|
  :Memeriksa apakah barang sedang dipinjam;
  |Sistem|
  if (Barang sedang dipinjam?) then (ya)
    :Menolak penghapusan dan menampilkan pemberitahuan;
  else (tidak)
    |Database|
    :Menghapus barang beserta foto-fotonya;
    |Sistem|
    :Menampilkan konfirmasi barang terhapus;
  endif
endswitch
|Pemilik|
:Melihat hasil pengelolaan barang;
stop
@enduml
```

</details>

## UC-11 · Setujui atau Tolak Permintaan

Pemilik memutuskan permintaan berstatus Diajukan. Persetujuan memeriksa ulang bentrok jadwal; hasilnya ditampilkan ke pemilik dan diberitahukan ke peminjam secara paralel.

**Swimlane:** Pemilik, Sistem, Database, Peminjam  
**Kebutuhan terkait:** FR-12, BR-05

<div align="center">
  <img src="../assets/activity-diagram/UC-11-setujui-atau-tolak.png" alt="Activity Diagram UC-11 Setujui atau Tolak Permintaan" width="100%"/>
</div>

**Penjelasan alur**

1. Pemilik membuka daftar permintaan masuk dan memilih satu permintaan.
2. Setujui: sistem dan database memeriksa ulang bentrok jadwal.
3. Jika jadwal bebas, status menjadi Disetujui; hasil ditampilkan ke pemilik dan pemberitahuan dikirim ke peminjam secara paralel.
4. Jika jadwal sudah terisi permintaan lain, persetujuan ditolak dengan pesan (alur 4a).
5. Tolak: pemilik dapat mengisi alasan; status menjadi Ditolak dan peminjam diberi tahu (alur 3a).

<details>
<summary>Kode PlantUML UC-11</summary>

```plantuml
@startuml UC-11-setujui-atau-tolak
title Activity Diagram UC-11 Setujui atau Tolak Permintaan
skinparam shadowing false
skinparam defaultFontName Arial
skinparam ArrowColor #333333
skinparam ActivityBorderColor #333333
skinparam ActivityBackgroundColor #E8F1FA
skinparam ActivityDiamondBorderColor #333333
skinparam ActivityDiamondBackgroundColor #E8F1FA
skinparam ActivityBarColor #000000
skinparam swimlaneBorderColor #333333
skinparam swimlaneBorderThickness 1.5
|Pemilik|
start
:Membuka daftar permintaan masuk;
|Sistem|
:Meminta permintaan berstatus Diajukan;
|Database|
:Mengambil permintaan Diajukan untuk barang pemilik;
|Sistem|
:Menampilkan daftar permintaan masuk;
|Pemilik|
:Memilih satu permintaan dan melihat detailnya;
if (Keputusan pemilik?) then (Setujui)
  |Sistem|
  :Memeriksa ulang bentrok jadwal;
  |Database|
  :Memeriksa permintaan lain yang sudah disetujui pada periode sama;
  |Sistem|
  if (Jadwal masih bebas?) then (ya)
    |Database|
    :Mengubah status menjadi Disetujui;
    |Sistem|
    fork
      :Menampilkan hasil persetujuan;
      |Pemilik|
      :Melihat status Disetujui;
    fork again
      |Sistem|
      :Mengirim pemberitahuan persetujuan;
      |Peminjam|
      :Menerima pemberitahuan persetujuan;
    end fork
  else (tidak)
    :Menolak persetujuan dan menampilkan pesan jadwal sudah terisi;
    |Pemilik|
    :Membaca pesan penolakan persetujuan;
  endif
else (Tolak)
  |Pemilik|
  :Mengisi alasan penolakan (opsional);
  |Sistem|
  :Memproses penolakan;
  |Database|
  :Mengubah status menjadi Ditolak dan menyimpan alasan;
  |Sistem|
  :Mengirim pemberitahuan penolakan;
  |Peminjam|
  :Menerima pemberitahuan penolakan;
endif
stop
@enduml
```

</details>

## UC-13 · Konfirmasi Pengembalian

Pemilik memeriksa barang yang kembali dan mengonfirmasi. Sistem menandai keterlambatan bila perlu, lalu memperbarui status peminjaman dan status barang secara paralel.

**Swimlane:** Pemilik, Sistem, Database  
**Kebutuhan terkait:** FR-14

<div align="center">
  <img src="../assets/activity-diagram/UC-13-konfirmasi-pengembalian.png" alt="Activity Diagram UC-13 Konfirmasi Pengembalian" width="100%"/>
</div>

**Penjelasan alur**

1. Pemilik membuka peminjaman berjalan dan memeriksa barang yang diterima.
2. Jika barang rusak atau tidak lengkap, pemilik mengisi catatan kondisi (alur 3a).
3. Pemilik memilih Konfirmasi Pengembalian; sistem mencatat tanggal pengembalian.
4. Jika tanggal kembali sudah lewat, sistem menandai peminjaman terlambat (alur 4a).
5. Secara paralel, database menyimpan status peminjaman Selesai dan mengubah status barang menjadi Tersedia.
6. Sistem menampilkan konfirmasi dan pemilik melihat transaksi berstatus Selesai.

<details>
<summary>Kode PlantUML UC-13</summary>

```plantuml
@startuml UC-13-konfirmasi-pengembalian
title Activity Diagram UC-13 Konfirmasi Pengembalian
skinparam shadowing false
skinparam defaultFontName Arial
skinparam ArrowColor #333333
skinparam ActivityBorderColor #333333
skinparam ActivityBackgroundColor #E8F1FA
skinparam ActivityDiamondBorderColor #333333
skinparam ActivityDiamondBackgroundColor #E8F1FA
skinparam ActivityBarColor #000000
skinparam swimlaneBorderColor #333333
skinparam swimlaneBorderThickness 1.5
|Pemilik|
start
:Membuka peminjaman yang sedang berjalan;
:Memeriksa barang yang diterima kembali;
if (Barang rusak atau tidak lengkap?) then (ya)
  :Mengisi catatan kondisi;
else (tidak)
endif
:Memilih Konfirmasi Pengembalian;
|Sistem|
:Mencatat tanggal pengembalian;
if (Tanggal kembali sudah lewat?) then (ya)
  :Menandai peminjaman sebagai terlambat;
else (tidak)
endif
fork
  |Database|
  :Menyimpan tanggal pengembalian dan status peminjaman Selesai;
fork again
  |Database|
  :Mengubah status barang menjadi Tersedia;
end fork
|Sistem|
:Menampilkan konfirmasi pengembalian berhasil;
|Pemilik|
:Melihat transaksi berstatus Selesai;
stop
@enduml
```

</details>

## 🔣 Keterangan Simbol

| No. | Simbol | Sintaks PlantUML | Keterangan |
|---|---|---|---|
| 1 | Initial node (lingkaran hitam) | `start` | Titik awal aktivitas |
| 2 | Action (persegi membulat) | `:Nama aktivitas;` | Satu langkah aktivitas yang dilakukan pelaku |
| 3 | Control flow (panah) | urutan baris | Arah alur dari satu aktivitas ke aktivitas berikutnya |
| 4 | Decision node (belah ketupat) dan guard | `if (kondisi?) then (ya) else (tidak)`, `switch` | Percabangan; guard menandai kondisi tiap cabang |
| 5 | Merge node | `endif`, `endswitch`, `repeat while` | Penggabungan kembali cabang alur |
| 6 | Fork dan join (bar hitam) | `fork`, `fork again`, `end fork` | Pemecahan dan penggabungan aktivitas paralel |
| 7 | Swimlane / partition | `\|Nama Pelaku\|` | Mengelompokkan aktivitas menurut pelaku, sistem, atau database |
| 8 | Activity final node (lingkaran bertepi) | `stop` | Akhir seluruh aktivitas |
| 9 | Perulangan | `repeat ... backward ... repeat while` | Alur kembali ke langkah sebelumnya (mis. memperbaiki isian) |

## 🛠️ Cara Membuat Gambar

1. Buka berkas `.puml` di `activity-diagram/puml/` dengan ekstensi **PlantUML** di VS Code (memerlukan Java dan Graphviz), atau tempel kodenya ke editor daring PlantUML.
2. Ekspor ke **PNG** atau **SVG**.
3. Simpan di `assets/activity-diagram/` dengan nama yang sama seperti berkas `.puml` (contoh: `UC-06-ajukan-peminjaman.png`).
4. Jika memakai SVG, ubah ekstensi pada tag `<img>` di dokumen ini.

Atau lewat baris perintah: `java -jar plantuml.jar -tpng activity-diagram/puml/*.puml`.
