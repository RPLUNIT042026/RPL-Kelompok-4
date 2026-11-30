# Activity Diagram (Revisi)

Diagram berikut direvisi mengikuti notasi **UML Activity Diagram** dan memisahkan tanggung jawab setiap pihak menggunakan swimlane/partition. Setiap diagram dibuat berdasarkan alur use case yang tersedia pada dokumen sumber: **Unggah Barang** dan **Transaksi Peminjaman**.

> **Catatan notasi:** Kode menggunakan sintaks PlantUML Activity Diagram (`@startuml`), bukan Mermaid flowchart, agar notasi aktivitas, node awal/akhir, keputusan, alur kontrol, dan swimlane dapat dinyatakan dengan lebih tepat. Render kode PlantUML untuk memperoleh diagram visual.

## 1. Activity Diagram — Use Case Unggah Barang

**Entitas/swimlane:** Pemilik dan Sistem.

```plantuml
@startuml
title Activity Diagram - Unggah Barang

|Pemilik|
start
:Masukkan detail barang;
:Tentukan harga atau jaminan (jika ada);
:Isi syarat peminjaman;

|Sistem|
:Validasi kelengkapan informasi;

while (Informasi sudah lengkap?) is (Tidak)
  |Pemilik|
  :Lengkapi atau perbaiki informasi barang;
  |Sistem|
  :Validasi ulang informasi;
endwhile (Ya)

:Simpan data barang;
:Atur status barang menjadi tersedia;

stop
@enduml
```

**Alur singkat:** Pemilik mengisi detail barang, harga/jaminan, dan syarat pinjam. Sistem memeriksa kelengkapan. Jika belum lengkap, pemilik memperbaiki data. Jika lengkap, sistem menyimpan data dan mengatur status barang menjadi tersedia.

## 2. Activity Diagram — Use Case Transaksi Peminjaman

**Entitas/swimlane:** Peminjam, Sistem, dan Pemilik.

```plantuml
@startuml
title Activity Diagram - Transaksi Peminjaman

|Peminjam|
start
:Cari barang;
:Pilih barang;
:Ajukan tanggal peminjaman;

|Sistem|
:Catat permintaan peminjaman;
:Kirim permintaan kepada pemilik;

|Pemilik|
:Tinjau permintaan peminjaman;
if (Permintaan disetujui?) then (Tidak)
  |Sistem|
  :Ubah status permintaan menjadi ditolak;
  :Sampaikan informasi penolakan kepada peminjam;
  stop
else (Ya)
  :Catat persetujuan pemilik;
endif

|Pemilik|
:Siapkan barang untuk diserahkan;

|Peminjam|
:Lakukan serah terima barang bersama pemilik;
:Gunakan barang;
:Kembalikan barang kepada pemilik;

|Pemilik|
:Terima barang yang dikembalikan;

|Sistem|
:Perbarui status transaksi menjadi selesai;

stop
@enduml
```

**Alur singkat:** Peminjam mencari dan memilih barang, lalu mengajukan tanggal peminjaman. Sistem mencatat serta meneruskan permintaan kepada pemilik. Pemilik memutuskan permintaan. Jika ditolak, sistem menyampaikan penolakan dan proses berakhir. Jika disetujui, proses berlanjut ke serah terima, penggunaan, pengembalian barang, dan pembaruan status transaksi oleh sistem.

## 3. Keterangan Simbol UML Activity Diagram

| No. | Nama simbol | Bentuk/notasi UML | Keterangan |
|---|---|---|---|
| 1 | Initial Node | Lingkaran hitam penuh (`●`) | Menandai titik awal aktivitas. |
| 2 | Activity / Action | Persegi panjang bersudut tumpul | Menunjukkan pekerjaan atau tindakan yang dilakukan aktor atau sistem. |
| 3 | Control Flow | Garis berpanah (`→`) | Menunjukkan urutan perpindahan dari satu aktivitas ke aktivitas berikutnya. |
| 4 | Decision Node | Belah ketupat (`◇`) | Memilih satu jalur berdasarkan kondisi, misalnya disetujui atau ditolak. |
| 5 | Merge Node | Belah ketupat (`◇`) | Menggabungkan kembali beberapa jalur alternatif menjadi satu alur. |
| 6 | Activity Final Node | Lingkaran dengan titik hitam di dalamnya (`◉`) | Menandai berakhirnya seluruh aktivitas. |
| 7 | Swimlane / Activity Partition | Kolom atau bagian berlabel nama aktor/entitas | Memisahkan aktivitas berdasarkan pihak yang bertanggung jawab, misalnya Peminjam, Pemilik, dan Sistem. |
| 8 | Fork Node | Batang tebal | Memecah satu alur menjadi beberapa aktivitas yang berjalan paralel. |
| 9 | Join Node | Batang tebal | Menggabungkan beberapa aktivitas paralel menjadi satu alur. |

## 4. Pembagian Aktor/Entitas

| Aktor/Entitas | Tanggung jawab dalam activity diagram |
|---|---|
| Pemilik | Mengisi informasi barang, memperbaiki data yang belum lengkap, meninjau permintaan, menyetujui/menolak peminjaman, menyiapkan dan menerima pengembalian barang. |
| Peminjam | Mencari dan memilih barang, mengajukan tanggal peminjaman, melakukan serah terima, menggunakan, serta mengembalikan barang. |
| Sistem | Memvalidasi dan menyimpan data barang, mengatur status ketersediaan, mencatat dan meneruskan permintaan, menyampaikan hasil keputusan, serta memperbarui status transaksi. |

**Catatan ruang lingkup:** Dokumen sumber memuat use case Unggah Barang dan Transaksi Peminjaman. Activity Diagram Registrasi tidak ditambahkan karena alur dan aturan registrasinya belum dijelaskan pada dokumen sumber. Jika use case Registrasi memang ada pada dokumen use case terpisah, diagramnya perlu dibuat berdasarkan alur tersebut agar tidak mengarang proses.
