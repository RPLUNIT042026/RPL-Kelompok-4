# BorrowMate (Sprint 3: frontend dan backend)

Aplikasi web peminjaman barang antar mahasiswa. **Django 5.1 + SQLite** untuk backend, **Django template + Tailwind CSS v4** untuk tampilan (responsif desktop dan HP, palet cozy, mengikuti WCAG 2.2 AA). Semua 16 halaman rencana mockup sudah berfungsi dengan database sungguhan.

> **Status pengujian (baca dulu):** kode ini ditulis tanpa bisa dijalankan dengan Django (lingkungan pembuatnya tidak memiliki Django). Versi sebelum notifikasi sudah dijalankan pengguna: 34 dari 35 test lulus. **Fitur notifikasi baru belum pernah dijalankan dengan Django**; jalankan `python manage.py test` setelah `makemigrations core` dan `migrate`.

## Sehari-hari (setelah semuanya terpasang)

Perintah pemasangan **tidak perlu diulang**. Tiap mau membuka web cukup:

```bash
.venv\Scripts\activate        # macOS/Linux: source .venv/bin/activate  (tiap membuka terminal baru)
python manage.py runserver
```

Atau klik dua kali **`jalankan.bat`** (Windows) / jalankan `bash jalankan.sh` (macOS/Linux): skrip itu menyiapkan lingkungan bila belum ada, menerapkan migrasi, lalu menjalankan server.

| Perintah | Kapan perlu |
|---|---|
| `pip install -r requirements.txt` | Sekali, atau saat `requirements.txt` berubah |
| `python manage.py makemigrations core` | Hanya saat **model** berubah (satu orang, lalu commit `core/migrations/`) |
| `python manage.py migrate` | Sekali, lalu setelah `git pull` yang membawa migrasi baru |
| `python manage.py createsuperuser` | Sekali per database |
| `python manage.py test` | Sebelum commit besar |

> **Pembaruan notifikasi:** fitur ini menambah model `Notification`. Jalankan `python manage.py makemigrations core` lalu `python manage.py migrate` sekali (membuat migrasi 0002), dan commit berkas migrasinya.

## Menjalankan pertama kali

Syarat: Python 3.10 atau lebih baru.

```bash
python -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install -r requirements.txt

python manage.py makemigrations core   # buat berkas migrasi (cukup SATU orang, lalu commit folder core/migrations/)
python manage.py migrate               # buat db.sqlite3
python manage.py test                  # jalankan test (laporkan bila ada yang gagal)
python manage.py createsuperuser       # akun admin pertama
python manage.py runserver
```

Buka http://127.0.0.1:8000/ lalu:

1. Masuk dengan akun admin (username dan kata sandi dari `createsuperuser`; boleh pula email).
2. Buka **Admin → Kategori** (`/admin-panel/kategori/`) dan tambahkan kategori. **Tanpa kategori, barang belum bisa ditambahkan.**
3. Daftarkan akun mahasiswa lewat `/daftar/` (NIM, nama, email, kata sandi), lalu coba alur lengkap: tambah barang, ajukan pinjam dari akun lain, setujui, dan seterusnya.

Database mulai **kosong**. Untuk menyiapkan data awal di komputer masing-masing, buat lewat halaman atau Django Admin (`/django-admin/`).

**Anggota tim lain** (setelah migrasi di-commit): `pip install -r requirements.txt`, `python manage.py migrate`, `python manage.py createsuperuser`, `python manage.py runserver`. Jangan commit `db.sqlite3` dan `media/` (sudah di `.gitignore`).

### Jika muncul masalah

| Pesan | Penyebab dan solusi |
|---|---|
| `No module named 'django'` / `'PIL'` | Lingkungan virtual belum aktif atau `pip install -r requirements.txt` belum dijalankan. |
| `no such table: core_...` | Belum `makemigrations core` dan `migrate`. |
| `Conflicting migrations` | Dua orang membuat migrasi berbeda. Hanya satu orang yang membuat, yang lain `git pull`. |
| Foto tidak tampil | `DEBUG = True` diperlukan untuk menyajikan `media/` saat pengembangan. |
| Galat template atau `AttributeError` | Kirimkan pesan lengkapnya; bagian ini belum pernah dijalankan dengan Django. |

## Fitur dan aturan bisnis

| Aturan | Di mana |
|---|---|
| BR-01 NIM valid, unik, kata sandi ter-hash (NFR-01) | `services.validate_register`, `create_user` |
| BR-02 tidak boleh meminjam barang sendiri | `services.request_blocker`; tombol disembunyikan **dan** ditolak di server |
| BR-03 tanggal kembali setelah pinjam | `validate_request_form` dan `CheckConstraint` database |
| BR-04 maksimal 7 hari | `validate_request_form` (`MAX_LOAN_DAYS`) |
| BR-05 / NFR-07 tanpa jadwal bentrok | `find_conflict`, diperiksa saat mengajukan **dan** saat menyetujui |
| BR-06 pengajuan kedaluwarsa 2 hari | `python manage.py expire_requests` (jadwalkan tiap jam dengan cron atau Task Scheduler) |
| BR-07 ulasan hanya setelah selesai | `review_context.can_review`; satu ulasan per penulis |
| Aksi sesuai status dan peran | `core/workflow.py` (state machine; dipakai tombol **dan** validasi server) |

Pengembalian dua langkah mengikuti rencana mockup: peminjam menekan **Tandai dikembalikan**, lalu pemilik **Konfirmasi penerimaan**. UC-13 menulis prakondisi "Dipinjam"; sesuaikan salah satu dokumen.

### Hak akses

| Halaman/aksi | Siapa |
|---|---|
| Semua halaman kecuali `/masuk/` dan `/daftar/` | Harus login |
| Ubah, sembunyikan, hapus barang | Hanya pemilik barang (selain itu 404) |
| Lihat dan ubah transaksi | Hanya pemilik, peminjam, dan admin (lihat saja). Orang lain mendapat 404 |
| `/admin-panel/...` | Hanya admin (`is_staff`); pengguna biasa mendapat 403 |

## Notifikasi

Setiap pengajuan dan perubahan status membuat notifikasi untuk pihak yang perlu tahu (`core/notifications.py`):

| Kejadian | Penerima |
|---|---|
| Pengajuan baru | Pemilik |
| Disetujui / ditolak | Peminjam |
| Dibatalkan, serah terima | Pihak lawan |
| Peminjam menandai dikembalikan | Pemilik |
| Pengembalian dikonfirmasi | Peminjam |
| Pengajuan kedaluwarsa (BR-06) | Kedua pihak |
| Ulasan diterima | Penerima ulasan |

- **Di aplikasi:** ikon lonceng di header dengan jumlah belum dibaca (angka, bukan hanya warna), halaman `/notifikasi/`, penanda **Baru**, dan **Tandai semua dibaca**.
- **Email:** dikirim setelah data berhasil tersimpan. Saat pengembangan, email **dicetak di terminal** (tidak dikirim sungguhan). Untuk email asli, ganti `EMAIL_BACKEND` di `settings.py` ke SMTP dan isi `EMAIL_HOST`, `EMAIL_HOST_USER`, dsb. Matikan dengan `NOTIFY_BY_EMAIL = False`.
- Notifikasi hanya dibuat bila aksi benar-benar berhasil (aksi yang ditolak tidak membuat notifikasi), dan hanya pemilik notifikasi yang dapat membukanya.

## Model database

| Model | Keterangan |
|---|---|
| `User` | Mengikuti class diagram: `full_name`, `nim`, `phone_number`, `role`, `is_active`. `username` diisi NIM. Login dengan NIM atau email. |
| `Category` | `name`, `slug` (otomatis), `description`. Tidak bisa dihapus selama dipakai barang. |
| `Item` | `owner`, `category`, `title`, `description`, `condition`, `pickup_location`, `borrowing_rules`, `is_available` (ditawarkan pemilik), `is_active` (moderasi admin). |
| `ItemImage` | Foto barang (`image`, `is_primary`, `sort_order`). Berkas ikut terhapus bersama barangnya. |
| `Transaction` | Peminjaman dengan `status`, `start_date`, `end_date`, `purpose`, `returned_at`. `is_late` dihitung otomatis. |
| `TransactionEvent` | Jejak perubahan status untuk garis waktu. |
| `Review` | Ulasan per transaksi. |
| `Notification` | Notifikasi di aplikasi (`recipient`, `message`, `url`, `is_read`). |

Class diagram, use case, analisis kebutuhan, dan sequence diagram sudah disamakan dengan kode (lihat folder `dokumen-sinkron`).

Keputusan desain yang perlu Anda ketahui:

- Barang yang **punya transaksi apa pun tidak dapat dihapus** (riwayat harus utuh); pemilik cukup menyembunyikannya. Ini lebih ketat dari UC-10 ("ditolak bila sedang dipinjam").
- "Sedang dipinjam" di katalog dihitung dari transaksi berstatus Dipinjam atau Menunggu konfirmasi. Barang tetap bisa diajukan untuk tanggal lain.
- Foto: JPG atau PNG, maksimal 2 MB, dan diverifikasi isinya dengan Pillow (bukan hanya ekstensi).

## Struktur

```
borrowmate/            pengaturan Django (settings.py memakai SQLite)
core/
  models.py            model database
  workflow.py          state machine transaksi (murni Python)
  services.py          query, validasi, dan operasi domain
  views.py             view tipis + pemeriksaan akses
  urls.py              semua URL bernama
  auth_backends.py     login NIM atau email
  admin.py             Django Admin cadangan (/django-admin/)
  notifications.py     notifikasi di aplikasi dan email
  tests.py             test otomatis
  management/commands/expire_requests.py
  templates/core/      base.html, komponen _*.html, 16 halaman
  static/css/          input.css (sumber) dan tailwind.css (hasil)
  static/js/app.js     peningkatan kecil (konfirmasi, hitung durasi, nama foto)
docs/screenshots/      tangkapan layar tampilan
```

## Mengubah tampilan (Tailwind)

CSS hasil kompilasi sudah disertakan, jadi Node.js tidak wajib. Untuk mengubah class atau token warna (`core/static/css/input.css`, blok `@theme`):

```bash
npm install -D tailwindcss @tailwindcss/cli
npm run css:watch
```

## Aksesibilitas (WCAG 2.2 AA)

- Status dan error tidak hanya dibedakan oleh warna: selalu ada ikon, teks, atau pola garis tepi (1.4.1).
- Area sentuh tombol minimal 44 px; target lain minimal 24 px (2.5.8). Fokus jelas, ada tautan "Lewati ke konten utama" (2.4.1, 2.4.7).
- Setiap kolom berlabel, pesan error terhubung lewat `aria-describedby` (3.3.1, 3.3.2). Satu `h1` per halaman, tabel punya `caption` dan `scope`.
- Kontras: header, hero, dan tombol utama memakai Pine-deep/Pine dengan teks putih (9,7 sampai 12,3:1). Sage dan Lake hanya aksen dan latar. Token turunan `Lake-dark`, `Pine-border`, dan `Pine-soft` `#44594F` ditambahkan agar lolos kontras; kontras teks diukur dari piksel hasil render (72 render, tidak ada yang di bawah ambang).
- Animasi (naik-memudar bertahap, kartu terangkat, latar bergerak pelan, transisi antar halaman) dimatikan total saat pengguna memilih "kurangi gerak". Transisi antar halaman memakai `@view-transition` (peningkatan progresif).

## Menuju produksi (belum dikerjakan)

Ganti `SECRET_KEY`, setel `DEBUG = False` dan `ALLOWED_HOSTS`, sajikan `media/` lewat web server, pertimbangkan PostgreSQL (tambahkan `select_for_update()` di `apply_action`), HTTPS, dan penjadwal untuk `expire_requests`. Email notifikasi masih dicetak di terminal; atur SMTP untuk pengiriman nyata. Belum ada notifikasi push atau real-time (daftar diperbarui saat halaman dimuat).

## Yang sudah dan belum diuji

- **Teruji oleh pengguna:** `python manage.py test` pada versi sebelum notifikasi: 34 dari 35 lulus; satu kegagalan karena data uji (sudah diperbaiki).
- **Teruji di lingkungan pembuat:** aturan status dan garis waktu (`workflow.py`), pengecekan statis (tidak ada nama tak terdefinisi, impor yang salah, atau URL bernama yang tak terdaftar), render semua 36 kondisi halaman di Chromium (1280 px dan 390 px) tanpa galat konsol atau luapan, kontras teks, dan animasi.
- **Belum teruji:** fitur notifikasi (model, hook, halaman, email) dan 12 test barunya di `core/tests.py`, serta perbaikan fixture test. Jalankan `python manage.py test` lagi. Juga Safari, Firefox, pembaca layar, dan perangkat HP nyata. Tailwind v4 memerlukan peramban modern (Safari 16.4+, Chrome 111+, Firefox 128+).
- Desain dibuat tanpa panduan skill `modern-web-guidance` (tidak dapat diunduh di lingkungan pembuatnya); jalankan di komputer Anda bila ingin memeriksa pola terbaru.
