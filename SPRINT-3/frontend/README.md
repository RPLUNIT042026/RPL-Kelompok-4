# BorrowMate: Frontend (Sprint 3)

Frontend web BorrowMate memakai **Django template + Tailwind CSS v4**. Semua 16 halaman rencana mockup tersedia, responsif untuk desktop dan HP, dengan palet cozy (Pine, Sage, Lake, Mist, Sand) dan mengikuti **WCAG 2.2 AA**.

> Status Sprint 3: **hanya frontend**. Belum ada database dan login sungguhan. Data yang tampil adalah **data contoh** di `core/services.py`.

## Menjalankan

```bash
python -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements.txt
python manage.py runserver
```

Buka http://127.0.0.1:8000/. Berkas CSS hasil kompilasi (`core/static/css/tailwind.css`) sudah disertakan, jadi **Node.js tidak wajib** untuk sekadar menjalankan.

## Mengubah tampilan (Tailwind)

Ubah class di template atau `core/static/css/input.css` (token warna ada di blok `@theme`), lalu kompilasi ulang:

```bash
npm install -D tailwindcss @tailwindcss/cli
npm run css:watch
```

## Halaman dan URL

| Kode | Halaman | URL | Template |
|---|---|---|---|
| M01 | Login | `/masuk/` | `login.html` |
| M02 | Registrasi | `/daftar/` | `register.html` |
| M03 | Profil saya | `/profil/` | `profile.html` |
| M04 | Katalog | `/` | `catalog.html` |
| M05 | Detail barang | `/barang/<id>/` | `item_detail.html` |
| M06 | Form pengajuan | `/barang/<id>/ajukan/` | `request_form.html` |
| M07 | Barang saya | `/barang-saya/` | `my_items.html` |
| M08 | Tambah/ubah barang | `/barang-saya/tambah/`, `/barang-saya/<id>/ubah/` | `item_form.html` |
| M09 | Permintaan masuk | `/permintaan-masuk/` | `incoming_requests.html` |
| M10 | Peminjaman saya | `/peminjaman/` | `my_requests.html` |
| M11 | Detail transaksi | `/transaksi/<id>/` | `transaction_detail.html` |
| M12 | Riwayat | `/riwayat/` | `history.html` |
| M13 | Form ulasan | `/transaksi/<id>/ulasan/` | `review_form.html` |
| M14 | Dashboard admin | `/admin-panel/` | `admin_dashboard.html` |
| M15 | Kelola kategori | `/admin-panel/kategori/` | `admin_categories.html` |
| M16 | Moderasi | `/admin-panel/moderasi/` | `admin_moderation.html` |

Untuk mencoba tiap status transaksi (M11), buka `/transaksi/1/` sampai `/transaksi/10/`. Pada mode demo ada pengalih peran Pemilik/Peminjam (`?sebagai=pemilik`).

## Struktur

```
borrowmate/          pengaturan Django
core/
  services.py        DATA CONTOH + pembuat konteks + validasi (diganti saat backend)
  views.py           view tipis: ambil konteks, validasi, render/redirect
  urls.py            semua URL bernama
  ui_data.py         ikon dan lencana status
  templatetags/ui.py {% icon %}, {% status_badge %}, {% late_flag %}
  templates/core/    base.html, _komponen.html, dan 16 halaman
  static/css/        input.css (sumber) dan tailwind.css (hasil)
  static/js/app.js   peningkatan kecil (konfirmasi, hitung durasi, nama foto)
```

## Menyambung backend dan database

Frontend dirancang agar **template tidak perlu diubah** saat backend dibuat. Yang berubah hanya `services.py` (dan sedikit `views.py`).

1. **Buat model** mengikuti class diagram: `User`, `Category`, `Item`, `ItemImage`. Gunakan nama field snake_case yang sama dengan data contoh (`title`, `description`, `condition`, `pickup_location`, `borrowing_rules`, `is_available`, `owner`, `category`).
2. **Model yang belum ada di class diagram:** `Transaction` (peminjaman, memuat `status`, `start_date`, `end_date`, `purpose`, `is_late`) dan `Review`. Halaman M09 sampai M13 membutuhkannya. Rancang dan tambahkan ke class diagram.
3. **Ganti isi fungsi di `services.py`** satu per satu. Setiap fungsi punya komentar `BACKEND:` yang menyebut padanan ORM-nya. Pertahankan **bentuk keluaran** (nama kunci pada dictionary) supaya template tetap jalan.
4. **Autentikasi:** ganti `CURRENT_USER` di `services.py` dan `context_processors.py` dengan `request.user`, tambahkan `login_required`, aktifkan apps `auth` dan `contenttypes`, aktifkan `DATABASES`, lalu jalankan `makemigrations` dan `migrate`. Ubah juga `SESSION_ENGINE` dan `MESSAGE_STORAGE` di `settings.py` ke bawaan Django.
5. **Aksi stub di `views.py`** (setujui, tolak, hapus, dll.) saat ini hanya menampilkan pesan. Isi dengan logika sebenarnya, termasuk aturan bisnis BR-02 sampai BR-07.
6. **Foto barang:** tambahkan `MEDIA_URL`/`MEDIA_ROOT` dan ganti kotak placeholder di `_item_card.html` serta `item_detail.html` dengan `<img>` (beri `alt` yang bermakna).
7. **Hapus mode demo:** setel `DEMO_MODE = False` di `settings.py`.

> **Penting:** menyembunyikan tombol di template **bukan pengamanan**. Setiap view yang mengubah data wajib memeriksa peran dan kepemilikan di server (mis. hanya pemilik barang yang boleh menyetujui permintaan).

### Peta fungsi `services.py` ke backend

| Fungsi | Padanan backend |
|---|---|
| `search_items` | `CatalogService.searchItems` |
| `my_requests_context`, `incoming_context`, `history_context` | `Transaction.objects.filter(...)` |
| `validate_request_form` | `ModelForm.clean()` (BR-03, BR-04, BR-05) |
| `validate_item_form` | `ModelForm` Item dan unggah `ItemImage` |
| `transaction_actions` | state machine; bisa dipakai apa adanya |
| `admin_dashboard_context` | agregasi `Count` per status |

## Aksesibilitas (WCAG 2.2 AA)

- Status dan error tidak hanya dibedakan oleh warna: selalu ada ikon, teks, atau pola garis tepi (1.4.1).
- Area sentuh tombol minimal 44 px; target lain minimal 24 px (2.5.8).
- Indikator fokus berupa garis Pine 3 px (2.4.7); ada tautan "Lewati ke konten utama" (2.4.1).
- Setiap kolom isian berlabel, pesan error terhubung lewat `aria-describedby` (3.3.1, 3.3.2).
- Satu `h1` per halaman, tabel memiliki `caption` dan `scope`, notifikasi memakai `role="status"` atau `role="alert"` (4.1.3).
- Kontras: Sage dan Lake hanya untuk latar/aksen. Token turunan `Lake-dark` (tautan) dan `Pine-border` (garis tepi) ditambahkan agar lolos kontras. Teks 4,5:1 dan komponen 3:1 sudah dihitung, tetapi **belum diuji dengan alat otomatis atau pembaca layar**.
- Menghormati `prefers-reduced-motion`.

## Catatan konsistensi dokumen

- Nama status mengikuti rencana mockup (Diajukan, Disetujui, Dipinjam, Menunggu konfirmasi pengembalian, Selesai, Ditolak, Dibatalkan). Sequence diagram dan UC-13 masih memakai istilah lain ("Menunggu Persetujuan", "Dikembalikan"). Seragamkan.
- "Status publikasi barang" di mockup M07 dipetakan ke `is_available` (sesuai class diagram: `toggleAvailability`).
- Class diagram punya `username` dan `phone_number`, sedangkan registrasi (FR-01) hanya meminta NIM, nama, email, kata sandi. Formulir registrasi mengikuti FR-01; `phone_number` bersifat opsional di profil.
- Enam halaman Should dan Could (M03, M12 sampai M16) belum punya mockup Figma; dirancang langsung dari rencana-mockup.md.

## Yang sudah dan belum diuji

- Dirender dan dipotret di Chromium (1280 px dan 390 px) untuk 36 kondisi halaman; tidak ada galat konsol, luapan horizontal, kolom tanpa label, atau tombol tanpa nama.
- **Belum dijalankan dengan Django sungguhan.** Template diuji lewat penerjemah ke Jinja2 yang meniru subset sintaks yang dipakai. Jalankan `python manage.py runserver` dan laporkan galat bila ada.
- Belum diuji di Safari/Firefox, pembaca layar, maupun perangkat HP nyata. Tailwind v4 memerlukan peramban modern (Safari 16.4+, Chrome 111+, Firefox 128+).
