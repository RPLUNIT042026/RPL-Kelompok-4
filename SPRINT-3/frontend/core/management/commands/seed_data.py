"""Command idempoten untuk mengisi data awal database SQLite BorrowMate."""
import datetime as dt

from django.core.management.base import BaseCommand

from core.models import Category, Item, Review, Transaction, User


class Command(BaseCommand):
    help = "Isi database dengan data awal BorrowMate"

    def handle(self, *args, **options):
        if User.objects.exists():
            self.stdout.write("Data sudah ada, proses seed dilewati.")
            return

        users_spec = [
            (1, "Sinta Maharani", "2211001234", "sinta@email.ac.id", "0812-3456-7890", "Teknik Informatika", "admin", True),
            (2, "Dimas Prakoso", "2211002001", "dimas@email.ac.id", "", "Teknik Informatika", "mahasiswa", True),
            (3, "Rani Wulandari", "2211002002", "rani@email.ac.id", "", "Sistem Informasi", "mahasiswa", True),
            (4, "Bagas Pratama", "2211002003", "bagas@email.ac.id", "", "Teknik Elektro", "mahasiswa", True),
            (5, "Nadia Putri", "2211002004", "nadia@email.ac.id", "", "Desain Komunikasi Visual", "mahasiswa", False),
            (6, "Raka Aditya", "2211002005", "raka@email.ac.id", "", "Teknik Sipil", "mahasiswa", True),
        ]
        users = {}
        for idx, name, nim, email, phone, jurusan, role, active in users_spec:
            u = User.objects.create_user(
                username=nim,
                password="borrowmate123",
                full_name=name,
                nim=nim,
                email=email,
                phone_number=phone,
                jurusan=jurusan,
                role=role,
                is_staff=(role == "admin"),
                is_active=active,
            )
            users[idx] = u

        cats_spec = [
            (1, "Elektronik", "elektronik", "Kamera, tripod, proyektor, dan perangkat elektronik lain"),
            (2, "Alat tulis dan praktikum", "alat-tulis-dan-praktikum", "Kalkulator, jangka sorong, dan alat praktikum"),
            (3, "Perlengkapan belajar", "perlengkapan-belajar", "Lampu belajar, penyangga laptop, dan sejenisnya"),
            (4, "Kegiatan dan acara", "kegiatan-dan-acara", "Mikrofon, ring light, dan perlengkapan acara"),
        ]
        cats = {
            idx: Category.objects.create(name=name, slug=slug, description=desc)
            for idx, name, slug, desc in cats_spec
        }

        items_spec = [
            (1, 2, 1, "Tripod kamera", "Tripod aluminium setinggi 1,6 m, cocok untuk kamera maupun ponsel. Dilengkapi kepala bola dan tas penyimpanan.", "Baik", "Perpustakaan FT, lantai 1", "Durasi maksimal 7 hari.\nKembalikan dalam kondisi yang sama.\nAmbil dan kembalikan di lokasi yang tertera.", True),
            (2, 1, 2, "Kalkulator ilmiah", "Kalkulator ilmiah dengan 417 fungsi, baterai baru.", "Sangat baik", "Asrama Putra", "Jangan dipakai saat ujian tanpa izin dosen.\nKembalikan beserta penutupnya.", True),
            (3, 2, 1, "Proyektor mini", "Proyektor mini 1080p dengan kabel HDMI dan remote.", "Baik", "Gedung C, lantai 2", "Bawa dengan tas yang disediakan.\nLaporkan bila lampu bermasalah.", False),
            (4, 3, 3, "Laptop stand", "Penyangga laptop aluminium, tinggi dapat diatur.", "Baik", "Kantin Pusat", "Kembalikan dalam keadaan bersih.", True),
            (5, 4, 1, "Kamera mirrorless", "Kamera mirrorless 24 MP dengan lensa kit dan dua baterai.", "Sangat baik", "Studio Multimedia", "Wajib memakai tali kamera.\nGanti rugi bila rusak karena kelalaian.", True),
            (6, 4, 4, "Mic wireless", "Mikrofon nirkabel dua kanal untuk acara kecil.", "Cukup", "Gedung B, lantai 1", "Baterai disediakan peminjam.", False),
            (7, 3, 4, "Ring light", "Ring light 12 inci dengan tripod kecil.", "Baik", "Asrama Putri", "Kembalikan beserta kabel USB.", True),
            (8, 1, 3, "Lampu belajar LED", "Lampu belajar LED dengan tiga tingkat cahaya.", "Baik", "Asrama Putra", "Kembalikan beserta adaptor.", True),
            (9, 1, 1, "Power bank 20.000 mAh", "Power bank 20.000 mAh, dua port USB dan satu USB-C.", "Baik", "Perpustakaan FT, lantai 1", "Kembalikan dalam keadaan terisi setengah atau lebih.", False),
        ]
        items = {
            idx: Item.objects.create(
                owner=users[o], category=cats[c], title=title, description=desc,
                condition=cond, pickup_location=loc, borrowing_rules_text=rules, is_available=avail,
            )
            for idx, o, c, title, desc, cond, loc, rules, avail in items_spec
        }

        d = dt.date
        txs_spec = [
            (3, 1, d(2026, 12, 12), d(2026, 12, 14), "diajukan", "Presentasi tugas besar"),
            (1, 1, d(2026, 12, 5), d(2026, 12, 7), "disetujui", "Praktikum fotografi"),
            (6, 1, d(2026, 11, 30), d(2026, 12, 3), "dipinjam", "Acara himpunan"),
            (4, 1, d(2026, 11, 20), d(2026, 11, 22), "selesai", "Mengerjakan skripsi"),
            (2, 6, d(2026, 12, 15), d(2026, 12, 17), "diajukan", "Ujian statistika"),
            (8, 5, d(2026, 12, 18), d(2026, 12, 20), "diajukan", "Belajar malam"),
            (9, 3, d(2026, 11, 25), d(2026, 11, 27), "menunggu_konfirmasi", "Kegiatan lapangan"),
            (2, 4, d(2026, 11, 10), d(2026, 11, 12), "selesai", "Ujian tengah semester"),
            (5, 1, d(2026, 11, 1), d(2026, 11, 3), "ditolak", "Dokumentasi kegiatan"),
            (7, 1, d(2026, 11, 8), d(2026, 11, 9), "dibatalkan", "Konten media sosial"),
        ]
        txs = [
            Transaction.objects.create(
                item=items[item_idx], borrower=users[b_idx],
                start_date=sd, end_date=ed, status=st, purpose=purpose,
            )
            for item_idx, b_idx, sd, ed, st, purpose in txs_spec
        ]

        Review.objects.create(transaction=txs[3], reviewer=users[1], reviewee=users[3], rating=5, comment="Barang sesuai deskripsi dan pemiliknya ramah.")
        Review.objects.create(transaction=txs[7], reviewer=users[4], reviewee=users[1], rating=5, comment="Pengembalian tepat waktu, komunikasi lancar.")
        self.stdout.write(self.style.SUCCESS("Seed data BorrowMate berhasil dibuat."))
