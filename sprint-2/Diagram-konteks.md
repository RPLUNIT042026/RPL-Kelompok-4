<div align="center">

# 🌐 Diagram Konteks

![Sprint](https://img.shields.io/badge/SPRINT-2-0F766E?style=flat-square)
![Dokumen](https://img.shields.io/badge/DOKUMEN-06-F59E0B?style=flat-square)

[⬅️ Kembali ke README](../README.md)

</div>

---

Diagram konteks (DFD Level 0) menggambarkan BorrowMate sebagai **satu proses utama** beserta entitas eksternal yang berinteraksi dengannya dan data yang mengalir di antaranya. Rincian proses internal dijabarkan pada DFD level berikutnya.

## 🗺️ Diagram

<div align="center">
  <img src="../assets/diagram-konteks.svg" alt="Diagram Konteks BorrowMate" width="100%"/>
</div>

## 📑 Entitas Eksternal

| Entitas | Peran terhadap sistem |
|---|---|
| Peminjam | Mencari barang dan mengajukan peminjaman |
| Pemilik | Menawarkan barang dan menanggapi permintaan |
| Admin | Mengelola pengguna dan memoderasi barang |

## 🔁 Aliran Data

### Peminjam

| Arah | Data |
|---|---|
| Peminjam → Sistem | Data registrasi dan login, kata kunci dan filter pencarian, pengajuan dan pembatalan peminjaman, ulasan peminjaman |
| Sistem → Peminjam | Daftar dan detail barang, status pengajuan, riwayat peminjaman, notifikasi |

### Pemilik

| Arah | Data |
|---|---|
| Pemilik → Sistem | Data barang, keputusan setujui atau tolak, konfirmasi serah terima, konfirmasi pengembalian |
| Sistem → Pemilik | Permintaan peminjaman masuk, status barang, riwayat peminjaman, notifikasi |

### Admin

| Arah | Data |
|---|---|
| Admin → Sistem | Data kelola pengguna, keputusan moderasi barang |
| Sistem → Admin | Daftar pengguna dan barang, laporan aktivitas |

## 🔗 Keterkaitan dengan Diagram Lain

- Entitas eksternal pada diagram ini sama dengan **aktor** pada [Use Case Diagram](02-use-case.md).
- Setiap aliran data berkaitan dengan use case tertentu, misalnya pengajuan peminjaman (UC-06) dan konfirmasi pengembalian (UC-13).
- Data yang disimpan oleh sistem dijabarkan pada [Class Diagram & ERD](05-class-diagram-dan-erd.md).
