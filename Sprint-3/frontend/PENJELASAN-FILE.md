# Penjelasan Fungsi Setiap File: BorrowMate Sprint 3

Proyek web peminjaman barang antar mahasiswa dengan **Django** (backend dan database SQLite) dan **Tailwind CSS** (tampilan). Dokumen ini menjelaskan singkat fungsi tiap file.

Alur sederhana saat halaman dibuka:

```
Peramban -> urls.py -> views.py -> services.py -> models.py (database)
                           |
                           +-> templates/*.html (tampilan) + tailwind.css (gaya)
```

## 1. File di folder utama

| File | Fungsi |
|---|---|
| `manage.py` | Pintu masuk semua perintah Django: `runserver`, `migrate`, `makemigrations`, `createsuperuser`, `test`. Tidak perlu diubah. |
| `requirements.txt` | Daftar paket Python yang dipasang dengan `pip install -r requirements.txt` (Django dan Pillow untuk foto). |
| `jalankan.bat` / `jalankan.sh` | Skrip sekali klik (Windows / macOS-Linux): menyiapkan lingkungan virtual, migrasi, lalu menjalankan server. |
| `package.json` | Perintah `npm run css` dan `css:watch` untuk mengompilasi ulang Tailwind. Hanya perlu bila mengubah gaya. |
| `.gitignore` | Daftar berkas yang tidak ikut ke GitHub (`.venv`, `db.sqlite3`, `media/`, `__pycache__`). |
| `README.md` | Panduan menjalankan, aturan bisnis, hak akses, model database, dan batas pengujian. |

## 2. Folder `borrowmate/` (pengaturan proyek)

| File | Fungsi |
|---|---|
| `settings.py` | Pengaturan Django: aplikasi terpasang, database SQLite, pengguna kustom, login dengan NIM atau email, folder foto (`media/`), email notifikasi. |
| `urls.py` | Pintu URL utama: mengarahkan ke Django Admin (`/django-admin/`) dan ke URL aplikasi (`core/urls.py`). |
| `wsgi.py` | Titik masuk saat aplikasi dipasang di server produksi. Tidak dipakai saat pengembangan. |
| `__init__.py` | Penanda bahwa folder ini paket Python. |

## 3. Folder `core/` (aplikasi utama)

### Logika dan data

| File | Fungsi |
|---|---|
| `models.py` | **Struktur database**: `User`, `Category`, `Item`, `ItemImage`, `Transaction`, `TransactionEvent`, `Review`, `Notification`. |
| `workflow.py` | **Aturan status peminjaman** (Diajukan, Disetujui, Dipinjam, Menunggu konfirmasi, Selesai, Ditolak, Dibatalkan): siapa boleh melakukan aksi apa. Tanpa Django, mudah diuji. |
| `services.py` | **Otak aplikasi**: query ke database, validasi formulir, cek bentrok jadwal, menjalankan aksi transaksi, menyimpan barang dan foto, data dashboard. |
| `notifications.py` | Membuat notifikasi di aplikasi (lonceng) dan mengirim email saat ada pengajuan atau perubahan status. |
| `views.py` | **Penghubung**: menerima permintaan dari peramban, memeriksa hak akses (login, pemilik, admin), memanggil `services.py`, lalu menampilkan halaman atau mengalihkan. |
| `urls.py` | Daftar semua alamat halaman (mis. `/barang-saya/`, `/transaksi/5/`) dan view yang melayaninya. |
| `auth_backends.py` | Membuat login bisa memakai **NIM atau email**. |
| `context_processors.py` | Menyediakan data ke semua halaman: pengguna yang login dan jumlah notifikasi belum dibaca (angka di lonceng). |
| `utils.py` | Fungsi bantu format tanggal Indonesia (mis. `12–14 Des 2026`) dan membaca tanggal dari formulir. |
| `ui_data.py` | Data tampilan: kumpulan ikon SVG dan definisi lencana status (ikon, teks, pola garis tepi). |
| `templatetags/ui.py` | Menjadikan ikon dan lencana tersedia di template: `{% icon "bell" %}`, `{% status_badge status %}`, `{% late_flag %}`. |
| `admin.py` | Mendaftarkan model ke Django Admin (`/django-admin/`) sebagai pengelola data cadangan. |
| `apps.py` | Konfigurasi aplikasi `core` untuk Django. Tidak perlu diubah. |
| `tests.py` | **Test otomatis** (`python manage.py test`): login, aturan bisnis, alur transaksi, hak akses, ulasan, notifikasi. |
| `management/commands/expire_requests.py` | Perintah `python manage.py expire_requests`: membatalkan pengajuan yang tidak diproses pemilik dalam 2 hari. |
| `migrations/` | Berisi riwayat perubahan struktur database. Berkas `0001_...` dan seterusnya dibuat oleh `makemigrations` dan **harus di-commit**. |
| `__init__.py` | Penanda paket Python (ada di beberapa folder). |

### Tampilan: `core/templates/core/`

Halaman utama (satu berkas = satu halaman):

| File | Halaman |
|---|---|
| `base.html` | **Kerangka semua halaman**: header, navigasi, lonceng, pesan, footer, navigasi bawah HP, latar dekoratif. |
| `login.html` / `register.html` | Masuk dan daftar akun (M01, M02) |
| `profile.html` | Profil saya dan ringkasan ulasan (M03) |
| `catalog.html` | Katalog barang dengan pencarian dan filter (M04) |
| `item_detail.html` | Detail barang (M05) |
| `request_form.html` | Form pengajuan peminjaman (M06) |
| `my_items.html` | Barang saya (M07) |
| `item_form.html` | Tambah atau ubah barang dan unggah foto (M08) |
| `incoming_requests.html` | Permintaan masuk untuk pemilik (M09) |
| `my_requests.html` | Peminjaman saya (M10) |
| `transaction_detail.html` | Detail transaksi, riwayat status, dan tombol aksi (M11) |
| `history.html` | Riwayat transaksi (M12) |
| `review_form.html` | Form ulasan (M13) |
| `admin_dashboard.html` | Dashboard admin (M14) |
| `admin_categories.html` | Kelola kategori (M15) |
| `admin_moderation.html` | Moderasi akun dan barang (M16) |
| `notifications.html` | Daftar notifikasi (M17) |

Potongan yang dipakai ulang (awalan `_`):

| File | Fungsi |
|---|---|
| `_hero.html` | Kepala halaman gelap berisi judul dan tombol kembali |
| `_field.html` | Satu kolom formulir lengkap (label, isian, bantuan, pesan error) |
| `_item_card.html` | Kartu barang di katalog |
| `_tx_row.html` | Baris transaksi dengan lencana status dan tombol aksi |
| `_empty.html` | Tampilan "daftar kosong" |
| `_admin_tabs.html` | Tab menu admin (Ringkasan, Kategori, Moderasi) |

### Gaya dan skrip: `core/static/`

| File | Fungsi |
|---|---|
| `css/input.css` | **Sumber gaya**: warna palet, komponen (tombol, kartu, hero), dan animasi. Ubah di sini untuk mengganti tampilan. |
| `css/tailwind.css` | Hasil kompilasi dari `input.css` yang dibaca peramban. **Jangan diedit manual**; dibuat ulang dengan `npm run css`. |
| `js/app.js` | JavaScript kecil: konfirmasi sebelum hapus atau batalkan, hitung durasi peminjaman, dan menampilkan nama foto yang dipilih. Halaman tetap berfungsi tanpanya. |

## 4. Folder pendukung

| Lokasi | Fungsi |
|---|---|
| `docs/screenshots/` | Tangkapan layar tampilan (desktop dan HP) untuk dokumentasi. |
| `dokumen-sinkron/` | Dokumen yang sudah disamakan dengan kode: class diagram, use case, analisis kebutuhan, sequence, activity diagram (beserta sumber `.puml`), rencana mockup, dan `CATATAN-PERUBAHAN.md`. |

## 5. Dibuat otomatis di komputer Anda (tidak ada di zip dan tidak ikut GitHub)

| Lokasi | Fungsi |
|---|---|
| `.venv/` | Lingkungan virtual Python berisi paket terpasang. |
| `db.sqlite3` | Database berisi semua data. Dibuat oleh `migrate`. |
| `media/` | Foto barang yang diunggah pengguna. |

## 6. Bagian mana yang diubah untuk keperluan apa

| Mau mengubah | Buka file |
|---|---|
| Warna, bentuk, animasi | `static/css/input.css` (lalu `npm run css`) |
| Isi atau tata letak sebuah halaman | file di `templates/core/` |
| Aturan bisnis atau validasi | `services.py` |
| Siapa boleh melakukan aksi apa pada transaksi | `workflow.py` |
| Menambah kolom database | `models.py`, lalu `makemigrations core` dan `migrate` |
| Menambah halaman baru | `views.py`, `urls.py`, dan template baru |
| Pesan notifikasi atau email | `notifications.py` |
| Pengaturan email, database, keamanan | `borrowmate/settings.py` |
