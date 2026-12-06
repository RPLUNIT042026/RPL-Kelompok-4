"""Model database BorrowMate.

Mengikuti class diagram Sprint 2 (User, Category, Item, ItemImage) dengan nama field
snake_case, ditambah model yang dibutuhkan alur peminjaman dan belum ada di class
diagram: Transaction, TransactionEvent, dan Review. Tambahkan ketiganya ke class diagram.
"""
from django.conf import settings
from django.contrib.auth.models import AbstractUser
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models
from django.db.models import F, Q
from django.db.models.signals import post_delete
from django.dispatch import receiver
from django.utils import timezone
from django.utils.text import slugify

from core import workflow
from core.utils import fmt_period


class User(AbstractUser):
    """Akun mahasiswa atau administrator.

    `username` diisi NIM untuk mahasiswa. Login dapat memakai NIM atau email
    (lihat core.auth_backends). Field `is_active` dari AbstractUser dipakai untuk
    menonaktifkan akun (UC-14); `is_staff` menandai administrator.
    """

    ROLE_CHOICES = [("mahasiswa", "Mahasiswa"), ("admin", "Administrator")]

    email = models.EmailField("email", unique=True)
    full_name = models.CharField("nama lengkap", max_length=150, blank=True)
    nim = models.CharField("NIM", max_length=20, unique=True, null=True, blank=True)
    phone_number = models.CharField("nomor telepon", max_length=20, blank=True)
    role = models.CharField(max_length=10, choices=ROLE_CHOICES, default="mahasiswa")

    @property
    def display_name(self):
        return self.full_name or self.username

    @property
    def is_admin(self):
        return self.is_staff or self.role == "admin"

    def __str__(self):
        return f"{self.display_name} ({self.nim or self.username})"


class Category(models.Model):
    name = models.CharField("nama", max_length=100, unique=True)
    slug = models.SlugField(max_length=110, unique=True, blank=True)
    description = models.CharField("deskripsi", max_length=255, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["name"]
        verbose_name_plural = "categories"

    def save(self, *args, **kwargs):
        if not self.slug:
            base = slugify(self.name) or "kategori"
            slug, n = base, 2
            while Category.objects.filter(slug=slug).exclude(pk=self.pk).exists():
                slug = f"{base}-{n}"
                n += 1
            self.slug = slug
        super().save(*args, **kwargs)

    def __str__(self):
        return self.name


class Item(models.Model):
    CONDITION_CHOICES = [(c, c) for c in ("Baru", "Sangat baik", "Baik", "Cukup")]

    owner = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="items")
    category = models.ForeignKey(Category, on_delete=models.PROTECT, related_name="items")
    title = models.CharField("nama barang", max_length=150)
    description = models.TextField("deskripsi")
    condition = models.CharField("kondisi", max_length=20, choices=CONDITION_CHOICES)
    pickup_location = models.CharField("lokasi pengambilan", max_length=200)
    borrowing_rules = models.TextField("aturan peminjaman", blank=True, help_text="Satu aturan per baris.")
    # Pemilik menampilkan/menyembunyikan barang di katalog (toggleAvailability).
    is_available = models.BooleanField("ditawarkan pemilik", default=True)
    # Admin menonaktifkan barang yang tidak layak (UC-15). Tambahan di luar class diagram.
    is_active = models.BooleanField("aktif (moderasi admin)", default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]

    @property
    def rules_list(self):
        return [line.strip() for line in self.borrowing_rules.splitlines() if line.strip()]

    @property
    def cover(self):
        """Foto sampul (getPrimaryImage). Memakai prefetch `images` bila tersedia."""
        images = list(self.images.all())
        return next((i for i in images if i.is_primary), images[0] if images else None)

    def __str__(self):
        return self.title


class ItemImage(models.Model):
    item = models.ForeignKey(Item, on_delete=models.CASCADE, related_name="images")
    image = models.ImageField(upload_to="items/%Y/%m/")
    caption = models.CharField(max_length=150, blank=True)
    is_primary = models.BooleanField(default=False)
    sort_order = models.PositiveSmallIntegerField(default=0)
    uploaded_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-is_primary", "sort_order", "id"]

    def __str__(self):
        return f"Foto {self.pk} untuk {self.item_id}"


@receiver(post_delete, sender=ItemImage)
def _hapus_berkas_foto(sender, instance, **kwargs):
    """Hapus berkas gambar dari penyimpanan saat baris ItemImage dihapus (termasuk lewat cascade)."""
    if instance.image:
        instance.image.delete(save=False)


class Transaction(models.Model):
    """Satu peminjaman: dari pengajuan sampai selesai (lihat core.workflow)."""

    item = models.ForeignKey(Item, on_delete=models.PROTECT, related_name="transactions")
    borrower = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name="borrowings")
    start_date = models.DateField("tanggal pinjam")
    end_date = models.DateField("tanggal kembali")
    purpose = models.TextField("tujuan penggunaan")
    status = models.CharField(max_length=30, choices=workflow.STATUS_CHOICES, default="diajukan", db_index=True)
    decision_note = models.CharField("catatan keputusan", max_length=255, blank=True)
    return_note = models.CharField("catatan kondisi saat kembali", max_length=255, blank=True)
    returned_at = models.DateField("tanggal dikembalikan", null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]
        constraints = [
            models.CheckConstraint(condition=Q(end_date__gt=F("start_date")), name="tx_end_after_start"),  # BR-03
        ]

    @property
    def owner(self):
        return self.item.owner

    @property
    def period(self):
        return fmt_period(self.start_date, self.end_date)

    @property
    def status_label(self):
        return workflow.STATUS_LABELS.get(self.status, self.status)

    @property
    def is_late(self):
        """Terlambat dihitung otomatis, bukan status tersendiri."""
        today = timezone.localdate()
        if self.status in workflow.ON_LOAN:
            return today > self.end_date
        if self.status == "selesai" and self.returned_at:
            return self.returned_at > self.end_date
        return False

    def __str__(self):
        return f"{self.item} oleh {self.borrower} ({self.status})"


class TransactionEvent(models.Model):
    """Jejak perubahan status untuk garis waktu (UC-08, halaman M11)."""

    transaction = models.ForeignKey(Transaction, on_delete=models.CASCADE, related_name="events")
    status = models.CharField(max_length=30, choices=workflow.STATUS_CHOICES)
    actor = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name="+")
    note = models.CharField(max_length=255, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["created_at", "id"]


class Review(models.Model):
    """Ulasan setelah transaksi selesai (BR-07)."""

    transaction = models.ForeignKey(Transaction, on_delete=models.CASCADE, related_name="reviews")
    reviewer = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="reviews_given")
    reviewee = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="reviews_received")
    rating = models.PositiveSmallIntegerField(validators=[MinValueValidator(1), MaxValueValidator(5)])
    comment = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        constraints = [
            models.UniqueConstraint(fields=["transaction", "reviewer"], name="review_unik_per_penulis"),
        ]


class Notification(models.Model):
    """Pemberitahuan di aplikasi (ikon lonceng). Email dikirim terpisah oleh core.notifications."""

    recipient = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="notifications")
    message = models.CharField(max_length=255)
    url = models.CharField(max_length=200, blank=True)
    is_read = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at", "-id"]
        indexes = [models.Index(fields=["recipient", "is_read"])]

    def __str__(self):
        return f"{self.recipient}: {self.message[:40]}"
