"""Test BorrowMate. Jalankan:  python manage.py test

Mencakup aturan bisnis (BR-02 sampai BR-07), state machine transaksi, hak akses,
dan unggah foto. Test aturan status murni ada di `test_workflow` (tanpa database).
"""
import datetime as dt
import shutil
import tempfile
from io import BytesIO

from django.core.files.uploadedfile import SimpleUploadedFile
from django.core import mail
from django.core.management import call_command
from django.test import SimpleTestCase, TestCase, override_settings
from django.urls import reverse
from django.utils import timezone

from core import workflow
from core.models import Category, Item, ItemImage, Notification, Review, Transaction, TransactionEvent, User

MEDIA = tempfile.mkdtemp(prefix="borrowmate-test-media-")


def png(name="foto.png"):
    from PIL import Image
    buf = BytesIO()
    Image.new("RGB", (12, 12), "red").save(buf, "PNG")
    return SimpleUploadedFile(name, buf.getvalue(), content_type="image/png")


def make_user(nim, **kw):
    kw.setdefault("email", f"{nim}@email.ac.id")
    kw.setdefault("full_name", f"Mahasiswa {nim}")
    return User.objects.create_user(username=nim, nim=nim, password="rahasia-kuat-123", **kw)


def make_item(owner, category, title="Tripod kamera", **kw):
    kw.setdefault("description", f"Deskripsi untuk {title}")
    return Item.objects.create(owner=owner, category=category, title=title,
                               condition="Baik", pickup_location="Perpustakaan FT", **kw)


def make_tx(item, borrower, start, end, status="diajukan"):
    tx = Transaction.objects.create(item=item, borrower=borrower, start_date=start, end_date=end, purpose="Praktikum", status=status)
    TransactionEvent.objects.create(transaction=tx, status="diajukan", actor=borrower)
    return tx


class WorkflowTests(SimpleTestCase):
    def test_hanya_pemilik_boleh_menyetujui(self):
        self.assertEqual(workflow.next_status("setujui", "diajukan", "pemilik"), "disetujui")
        self.assertIsNone(workflow.next_status("setujui", "diajukan", "peminjam"))

    def test_status_akhir_tidak_punya_transisi(self):
        for status in workflow.FINAL:
            for action in workflow.ACTIONS:
                for role in ("pemilik", "peminjam"):
                    self.assertIsNone(workflow.next_status(action, status, role))

    def test_pengembalian_dua_langkah(self):
        self.assertEqual(workflow.next_status("tandai_kembali", "dipinjam", "peminjam"), "menunggu_konfirmasi")
        self.assertEqual(workflow.next_status("konfirmasi_kembali", "menunggu_konfirmasi", "pemilik"), "selesai")
        self.assertIsNone(workflow.next_status("konfirmasi_kembali", "dipinjam", "pemilik"))


@override_settings(MEDIA_ROOT=MEDIA, PASSWORD_HASHERS=["django.contrib.auth.hashers.MD5PasswordHasher"])
class BaseCase(TestCase):  # MD5 hanya untuk test; aplikasi tetap memakai PBKDF2
    @classmethod
    def tearDownClass(cls):
        super().tearDownClass()
        shutil.rmtree(MEDIA, ignore_errors=True)

    def setUp(self):
        self.cat = Category.objects.create(name="Elektronik")
        self.owner = make_user("2211000001")
        self.borrower = make_user("2211000002")
        self.other = make_user("2211000003")
        self.admin = User.objects.create_user(username="admin", email="admin@email.ac.id", password="rahasia-kuat-123", is_staff=True)
        self.item = make_item(self.owner, self.cat)
        self.today = timezone.localdate()

    def login(self, user):
        self.client.force_login(user)


class AuthTests(BaseCase):
    def test_halaman_terproteksi_mengarah_ke_login(self):
        r = self.client.get(reverse("catalog"))
        self.assertRedirects(r, f"{reverse('login')}?next={reverse('catalog')}")

    def test_registrasi_berhasil_dan_kata_sandi_ter_hash(self):
        r = self.client.post(reverse("register"), {"full_name": "Sinta", "nim": "2211009999", "email": "sinta@email.ac.id", "password": "kata-sandi-aman-77"})
        self.assertRedirects(r, reverse("login"))
        u = User.objects.get(nim="2211009999")
        self.assertNotEqual(u.password, "kata-sandi-aman-77")
        self.assertTrue(u.check_password("kata-sandi-aman-77"))

    def test_registrasi_menolak_nim_dan_email_ganda(self):
        r = self.client.post(reverse("register"), {"full_name": "X", "nim": "2211000001", "email": "2211000002@email.ac.id", "password": "kata-sandi-aman-77"})
        self.assertEqual(r.status_code, 200)
        self.assertIn("nim", r.context["errors"])
        self.assertIn("email", r.context["errors"])

    def test_login_dengan_nim_dan_email(self):
        for ident in ("2211000001", "2211000001@email.ac.id"):
            self.client.logout()
            r = self.client.post(reverse("login"), {"identifier": ident, "password": "rahasia-kuat-123"})
            self.assertRedirects(r, reverse("catalog"), msg_prefix=ident)

    def test_login_salah_dan_akun_nonaktif(self):
        r = self.client.post(reverse("login"), {"identifier": "2211000001", "password": "salah"})
        self.assertIn("form", r.context["errors"])
        self.owner.is_active = False
        self.owner.save()
        r = self.client.post(reverse("login"), {"identifier": "2211000001", "password": "rahasia-kuat-123"})
        self.assertIn("dinonaktifkan", r.context["errors"]["form"])

    def test_next_tidak_boleh_ke_situs_lain(self):
        r = self.client.post(f"{reverse('login')}?next=https://situs-jahat.example/", {"identifier": "2211000001", "password": "rahasia-kuat-123"})
        self.assertRedirects(r, reverse("catalog"))


class CatalogAndItemTests(BaseCase):
    def test_pencarian_dan_filter(self):
        make_item(self.owner, Category.objects.create(name="Alat tulis"), title="Kalkulator")
        self.login(self.borrower)
        r = self.client.get(reverse("catalog"), {"q": "tripod"})
        self.assertEqual([i.title for i in r.context["items"]], ["Tripod kamera"])
        r = self.client.get(reverse("catalog"), {"kategori": str(self.cat.pk)})
        self.assertEqual(len(r.context["items"]), 1)

    def test_barang_tersembunyi_dan_dinonaktifkan_tidak_tampil(self):
        make_item(self.owner, self.cat, title="Tersembunyi", is_available=False)
        make_item(self.owner, self.cat, title="Dimoderasi", is_active=False)
        self.login(self.borrower)
        titles = [i.title for i in self.client.get(reverse("catalog")).context["items"]]
        self.assertEqual(titles, ["Tripod kamera"])

    def test_tambah_barang_wajib_foto_dan_valid(self):
        self.login(self.owner)
        data = {"title": "Lampu", "description": "LED", "category": "Elektronik", "condition": "Baik", "pickup_location": "Asrama"}
        r = self.client.post(reverse("item_create"), data)
        self.assertIn("photos", r.context["errors"])
        bad = SimpleUploadedFile("x.png", b"bukan gambar", content_type="image/png")
        r = self.client.post(reverse("item_create"), {**data, "photos": [bad]})
        self.assertIn("photos", r.context["errors"])
        r = self.client.post(reverse("item_create"), {**data, "photos": [png("a.png"), png("b.png")]})
        self.assertRedirects(r, reverse("my_items"))
        item = Item.objects.get(title="Lampu")
        self.assertEqual(item.images.count(), 2)
        self.assertEqual(item.images.filter(is_primary=True).count(), 1)

    def test_pengguna_lain_tidak_boleh_mengubah_barang(self):
        self.login(self.borrower)
        self.assertEqual(self.client.get(reverse("item_edit", args=[self.item.pk])).status_code, 404)
        self.assertEqual(self.client.post(reverse("item_toggle", args=[self.item.pk])).status_code, 404)
        self.assertEqual(self.client.post(reverse("item_delete", args=[self.item.pk])).status_code, 404)

    def test_hapus_barang_dan_fotonya(self):
        ItemImage.objects.create(item=self.item, image=png(), is_primary=True)
        self.login(self.owner)
        self.client.post(reverse("item_delete", args=[self.item.pk]))
        self.assertFalse(Item.objects.filter(pk=self.item.pk).exists())
        self.assertEqual(ItemImage.objects.count(), 0)

    def test_hapus_ditolak_bila_punya_transaksi(self):
        make_tx(self.item, self.borrower, self.today, self.today + dt.timedelta(days=2))
        self.login(self.owner)
        self.client.post(reverse("item_delete", args=[self.item.pk]))
        self.assertTrue(Item.objects.filter(pk=self.item.pk).exists())


class RequestTests(BaseCase):
    def url(self):
        return reverse("request_create", args=[self.item.pk])

    def post(self, start, end, purpose="Praktikum"):
        return self.client.post(self.url(), {"start_date": start.isoformat(), "end_date": end.isoformat(), "purpose": purpose})

    def test_tidak_boleh_meminjam_barang_sendiri(self):  # BR-02
        self.login(self.owner)
        r = self.client.get(self.url())
        self.assertRedirects(r, reverse("item_detail", args=[self.item.pk]))

    def test_validasi_tanggal(self):  # BR-03 dan BR-04
        self.login(self.borrower)
        d = self.today + dt.timedelta(days=1)
        self.assertIn("end_date", self.post(d, d).context["errors"])
        self.assertIn("end_date", self.post(d, d + dt.timedelta(days=8)).context["errors"])
        self.assertIn("start_date", self.post(self.today - dt.timedelta(days=1), d).context["errors"])

    def test_pengajuan_berhasil_berstatus_diajukan(self):
        self.login(self.borrower)
        d = self.today + dt.timedelta(days=1)
        r = self.post(d, d + dt.timedelta(days=2))
        self.assertRedirects(r, reverse("my_requests"))
        tx = Transaction.objects.get()
        self.assertEqual((tx.status, tx.borrower), ("diajukan", self.borrower))
        self.assertEqual(tx.events.count(), 1)

    def test_jadwal_bentrok_ditolak(self):  # BR-05
        d = self.today + dt.timedelta(days=3)
        make_tx(self.item, self.other, d, d + dt.timedelta(days=3), status="disetujui")
        self.login(self.borrower)
        r = self.post(d + dt.timedelta(days=1), d + dt.timedelta(days=2))
        self.assertIn("conflict", r.context["errors"])
        self.assertEqual(Transaction.objects.count(), 1)

    def test_pengajuan_yang_belum_disetujui_tidak_memblokir(self):
        d = self.today + dt.timedelta(days=3)
        make_tx(self.item, self.other, d, d + dt.timedelta(days=3), status="diajukan")
        self.login(self.borrower)
        self.assertRedirects(self.post(d, d + dt.timedelta(days=1)), reverse("my_requests"))


class TransactionFlowTests(BaseCase):
    def setUp(self):
        super().setUp()
        self.tx = make_tx(self.item, self.borrower, self.today + dt.timedelta(days=1), self.today + dt.timedelta(days=3))

    def act(self, user, action):
        self.login(user)
        self.client.post(reverse("transaction_action", args=[self.tx.pk, action]))
        self.tx.refresh_from_db()

    def test_siklus_lengkap(self):
        for user, action, expected in [
            (self.owner, "setujui", "disetujui"), (self.borrower, "serah_terima", "dipinjam"),
            (self.borrower, "tandai_kembali", "menunggu_konfirmasi"), (self.owner, "konfirmasi_kembali", "selesai"),
        ]:
            self.act(user, action)
            self.assertEqual(self.tx.status, expected)
        self.assertEqual(self.tx.returned_at, self.today)
        self.assertEqual(self.tx.events.count(), 5)

    def test_peminjam_tidak_boleh_menyetujui(self):
        self.act(self.borrower, "setujui")
        self.assertEqual(self.tx.status, "diajukan")

    def test_orang_luar_tidak_bisa_melihat_atau_mengubah(self):
        self.login(self.other)
        self.assertEqual(self.client.get(reverse("transaction_detail", args=[self.tx.pk])).status_code, 404)
        self.act(self.other, "setujui")
        self.assertEqual(self.tx.status, "diajukan")

    def test_persetujuan_ditolak_bila_jadwal_sudah_terisi(self):  # UC-11 alur 4a
        make_tx(self.item, self.other, self.tx.start_date, self.tx.end_date, status="disetujui")
        self.act(self.owner, "setujui")
        self.assertEqual(self.tx.status, "diajukan")

    def test_peminjam_boleh_membatalkan_saat_diajukan(self):
        self.act(self.borrower, "batalkan")
        self.assertEqual(self.tx.status, "dibatalkan")

    def test_status_akhir_tidak_bisa_diubah(self):
        self.act(self.owner, "tolak")
        self.assertEqual(self.tx.status, "ditolak")
        self.act(self.owner, "setujui")
        self.assertEqual(self.tx.status, "ditolak")

    def test_penanda_terlambat_dihitung_otomatis(self):
        self.tx.status = "dipinjam"
        self.tx.start_date = self.today - dt.timedelta(days=5)
        self.tx.end_date = self.today - dt.timedelta(days=2)
        self.tx.save()
        self.assertTrue(self.tx.is_late)

    def test_pengajuan_kedaluwarsa_dibatalkan_otomatis(self):  # BR-06
        Transaction.objects.filter(pk=self.tx.pk).update(created_at=timezone.now() - dt.timedelta(days=3))
        call_command("expire_requests", verbosity=0)
        self.tx.refresh_from_db()
        self.assertEqual(self.tx.status, "dibatalkan")


class ReviewTests(BaseCase):
    def setUp(self):
        super().setUp()
        self.tx = make_tx(self.item, self.borrower, self.today, self.today + dt.timedelta(days=2), status="selesai")

    def test_ulasan_hanya_setelah_selesai(self):  # BR-07
        self.tx.status = "dipinjam"
        self.tx.save()
        self.login(self.borrower)
        r = self.client.post(reverse("review_create", args=[self.tx.pk]), {"rating": "5"})
        self.assertRedirects(r, reverse("transaction_detail", args=[self.tx.pk]))
        self.assertEqual(Review.objects.count(), 0)

    def test_ulasan_tersimpan_sekali_per_penulis(self):
        self.login(self.borrower)
        self.client.post(reverse("review_create", args=[self.tx.pk]), {"rating": "4", "comment": "Bagus"})
        r = self.client.post(reverse("review_create", args=[self.tx.pk]), {"rating": "5"})
        self.assertEqual(Review.objects.count(), 1)
        review = Review.objects.get()
        self.assertEqual((review.reviewer, review.reviewee, review.rating), (self.borrower, self.owner, 4))

    def test_rating_wajib(self):
        self.login(self.owner)
        r = self.client.post(reverse("review_create", args=[self.tx.pk]), {"comment": "x"})
        self.assertIn("rating", r.context["errors"])


class AdminTests(BaseCase):
    def test_pengguna_biasa_tidak_boleh_masuk_panel_admin(self):
        self.login(self.borrower)
        self.assertEqual(self.client.get(reverse("admin_dashboard")).status_code, 403)
        self.assertEqual(self.client.post(reverse("user_toggle", args=[self.owner.pk])).status_code, 403)

    def test_admin_menonaktifkan_akun_dan_barang(self):
        self.login(self.admin)
        self.client.post(reverse("user_toggle", args=[self.owner.pk]))
        self.owner.refresh_from_db()
        self.assertFalse(self.owner.is_active)
        self.client.post(reverse("moderate_item", args=[self.item.pk]))
        self.item.refresh_from_db()
        self.assertFalse(self.item.is_active)

    def test_kategori_yang_dipakai_tidak_bisa_dihapus(self):
        self.login(self.admin)
        self.client.post(reverse("category_delete", args=[self.cat.pk]))
        self.assertTrue(Category.objects.filter(pk=self.cat.pk).exists())
        empty = Category.objects.create(name="Kosong")
        self.client.post(reverse("category_delete", args=[empty.pk]))
        self.assertFalse(Category.objects.filter(pk=empty.pk).exists())

    def test_dashboard_menampilkan_semua_status(self):
        self.login(self.admin)
        r = self.client.get(reverse("admin_dashboard"))
        self.assertEqual(len(r.context["per_status"]), len(workflow.STATUS_CHOICES))


class NotificationTests(BaseCase):
    def mine(self, user):
        return list(Notification.objects.filter(recipient=user))

    def test_pengajuan_baru_memberi_tahu_pemilik(self):
        self.login(self.borrower)
        d = self.today + dt.timedelta(days=1)
        self.client.post(reverse("request_create", args=[self.item.pk]),
                         {"start_date": d.isoformat(), "end_date": (d + dt.timedelta(days=2)).isoformat(), "purpose": "Praktikum"})
        notes = self.mine(self.owner)
        self.assertEqual(len(notes), 1)
        self.assertIn("Tripod kamera", notes[0].message)
        self.assertEqual(notes[0].url, reverse("transaction_detail", args=[Transaction.objects.get().pk]))
        self.assertEqual(self.mine(self.borrower), [])

    def test_alur_transaksi_memberi_tahu_pihak_lawan(self):
        tx = make_tx(self.item, self.borrower, self.today + dt.timedelta(days=1), self.today + dt.timedelta(days=3))

        def act(user, action):
            self.login(user)
            self.client.post(reverse("transaction_action", args=[tx.pk, action]))

        act(self.owner, "setujui")
        self.assertEqual(len(self.mine(self.borrower)), 1)
        act(self.borrower, "serah_terima")
        self.assertEqual(len(self.mine(self.owner)), 1)
        act(self.borrower, "tandai_kembali")
        self.assertEqual(len(self.mine(self.owner)), 2)
        act(self.owner, "konfirmasi_kembali")
        self.assertEqual(len(self.mine(self.borrower)), 2)

    def test_aksi_gagal_tidak_membuat_notifikasi(self):
        tx = make_tx(self.item, self.borrower, self.today + dt.timedelta(days=1), self.today + dt.timedelta(days=3))
        self.login(self.borrower)
        self.client.post(reverse("transaction_action", args=[tx.pk, "setujui"]))  # peminjam tidak berhak
        self.assertEqual(Notification.objects.count(), 0)

    def test_kedaluwarsa_memberi_tahu_kedua_pihak(self):
        tx = make_tx(self.item, self.borrower, self.today, self.today + dt.timedelta(days=2))
        Transaction.objects.filter(pk=tx.pk).update(created_at=timezone.now() - dt.timedelta(days=3))
        call_command("expire_requests", verbosity=0)
        self.assertEqual(len(self.mine(self.borrower)), 1)
        self.assertEqual(len(self.mine(self.owner)), 1)

    def test_ulasan_memberi_tahu_penerima(self):
        tx = make_tx(self.item, self.borrower, self.today, self.today + dt.timedelta(days=2), status="selesai")
        self.login(self.borrower)
        self.client.post(reverse("review_create", args=[tx.pk]), {"rating": "5"})
        self.assertEqual(len(self.mine(self.owner)), 1)

    def test_daftar_hanya_milik_sendiri_dan_jumlah_belum_dibaca(self):
        from core import notifications
        notifications.notify(self.owner, "Untuk pemilik")
        notifications.notify(self.borrower, "Untuk peminjam", "/riwayat/")
        self.login(self.borrower)
        r = self.client.get(reverse("notifications"))
        self.assertEqual([n.message for n in r.context["notifications"]], ["Untuk peminjam"])
        self.assertEqual(r.context["unread_count"], 1)

    def test_buka_menandai_dibaca_dan_mengarahkan(self):
        from core import notifications
        n = notifications.notify(self.borrower, "Halo", "/riwayat/")
        self.login(self.borrower)
        r = self.client.get(reverse("notification_open", args=[n.pk]))
        self.assertRedirects(r, "/riwayat/", fetch_redirect_response=False)
        n.refresh_from_db()
        self.assertTrue(n.is_read)

    def test_tidak_bisa_membuka_notifikasi_orang_lain(self):
        from core import notifications
        n = notifications.notify(self.owner, "Rahasia")
        self.login(self.borrower)
        self.assertEqual(self.client.get(reverse("notification_open", args=[n.pk])).status_code, 404)

    def test_tandai_semua_dibaca(self):
        from core import notifications
        notifications.notify(self.borrower, "A")
        notifications.notify(self.borrower, "B")
        self.login(self.borrower)
        self.client.post(reverse("notification_read_all"))
        self.assertEqual(Notification.objects.filter(recipient=self.borrower, is_read=False).count(), 0)

    def test_tautan_ke_situs_lain_tidak_diikuti(self):
        from core import notifications
        n = notifications.notify(self.borrower, "Jahat", "https://situs-jahat.example/")
        self.login(self.borrower)
        self.assertRedirects(self.client.get(reverse("notification_open", args=[n.pk])), reverse("notifications"))

    @override_settings(NOTIFY_BY_EMAIL=True)
    def test_email_terkirim_setelah_commit(self):
        from core import notifications
        with self.captureOnCommitCallbacks(execute=True):
            notifications.notify(self.owner, "Ada pengajuan baru", "/transaksi/1/")
        self.assertEqual(len(mail.outbox), 1)
        self.assertEqual(mail.outbox[0].to, [self.owner.email])
        self.assertIn("/transaksi/1/", mail.outbox[0].body)

    @override_settings(NOTIFY_BY_EMAIL=False)
    def test_email_dapat_dimatikan(self):
        from core import notifications
        with self.captureOnCommitCallbacks(execute=True):
            notifications.notify(self.owner, "Tanpa email")
        self.assertEqual(len(mail.outbox), 0)
