"""Model database BorrowMate."""
import datetime as dt

from django.contrib.auth.models import AbstractUser
from django.db import models
from django.utils.text import slugify

from core import ui_data

MONTHS = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"]


def fmt_date(d):
    return f"{d.day} {MONTHS[d.month - 1]} {d.year}"


def fmt_period(a, b):
    if a.year == b.year and a.month == b.month:
        return f"{a.day}–{b.day} {MONTHS[a.month - 1]} {a.year}"
    return f"{fmt_date(a)} – {fmt_date(b)}"


class User(AbstractUser):
    ROLE_CHOICES = [("mahasiswa", "Mahasiswa"), ("admin", "Admin")]

    full_name = models.CharField(max_length=120)
    nim = models.CharField(max_length=32, unique=True)
    email = models.EmailField(unique=True)
    phone_number = models.CharField(max_length=30, blank=True)
    jurusan = models.CharField(max_length=100, blank=True)
    role = models.CharField(max_length=20, choices=ROLE_CHOICES, default="mahasiswa")

    @property
    def is_admin(self):
        return self.role == "admin" or self.is_staff

    def __str__(self):
        return f"{self.full_name} ({self.nim})"


class Category(models.Model):
    name = models.CharField(max_length=80, unique=True)
    slug = models.SlugField(max_length=100, unique=True)
    description = models.TextField(blank=True)

    class Meta:
        ordering = ["name"]

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = slugify(self.name)
        super().save(*args, **kwargs)

    def __str__(self):
        return self.name


class Item(models.Model):
    owner = models.ForeignKey(User, on_delete=models.CASCADE, related_name="items")
    category = models.ForeignKey(Category, on_delete=models.PROTECT, related_name="items")
    title = models.CharField(max_length=140)
    description = models.TextField()
    condition = models.CharField(max_length=40)
    pickup_location = models.CharField(max_length=140)
    borrowing_rules_text = models.TextField(blank=True)
    is_available = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-id"]

    @property
    def borrowing_rules(self):
        return [line.strip() for line in self.borrowing_rules_text.splitlines() if line.strip()]

    @property
    def primary_image_url(self):
        img = self.images.filter(is_primary=True).first() or self.images.first()
        return img.file.url if img else None

    @property
    def photo_count(self):
        return self.images.count()

    def __str__(self):
        return self.title


class ItemImage(models.Model):
    item = models.ForeignKey(Item, on_delete=models.CASCADE, related_name="images")
    file = models.FileField(upload_to="items/")
    is_primary = models.BooleanField(default=False)

    class Meta:
        ordering = ["-is_primary", "id"]


class Transaction(models.Model):
    ACTIVE_STATUSES = ("disetujui", "dipinjam", "menunggu_konfirmasi")
    FINAL_STATUSES = ("selesai", "ditolak", "dibatalkan")
    STATUS_CHOICES = [(k, v["label"]) for k, v in ui_data.STATUS.items()]

    # Peta transisi state machine: action -> (status_asal, status_tujuan, peran_diizinkan)
    TRANSITIONS = {
        "setujui": ("diajukan", "disetujui", ("pemilik",)),
        "tolak": ("diajukan", "ditolak", ("pemilik",)),
        "batalkan": (("diajukan", "disetujui"), "dibatalkan", ("peminjam", "pemilik")),
        "serah_terima": ("disetujui", "dipinjam", ("pemilik", "peminjam")),
        "tandai_kembali": ("dipinjam", "menunggu_konfirmasi", ("peminjam",)),
        "konfirmasi_kembali": ("menunggu_konfirmasi", "selesai", ("pemilik",)),
    }

    item = models.ForeignKey(Item, on_delete=models.CASCADE, related_name="transactions")
    borrower = models.ForeignKey(User, on_delete=models.CASCADE, related_name="borrowed_transactions")
    start_date = models.DateField()
    end_date = models.DateField()
    purpose = models.TextField()
    status = models.CharField(max_length=32, choices=STATUS_CHOICES, default="diajukan")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-id"]

    @property
    def owner(self):
        return self.item.owner

    @property
    def is_late(self):
        return self.status == "dipinjam" and dt.date.today() > self.end_date

    @property
    def period(self):
        return fmt_period(self.start_date, self.end_date)

    @property
    def status_label(self):
        return ui_data.status_label(self.status)

    def has_schedule_conflict(self):
        return Transaction.objects.filter(
            item=self.item,
            status__in=self.ACTIVE_STATUSES,
            start_date__lte=self.end_date,
            end_date__gte=self.start_date,
        ).exclude(pk=self.pk).exists()


class Review(models.Model):
    transaction = models.OneToOneField(Transaction, on_delete=models.CASCADE, related_name="review")
    reviewer = models.ForeignKey(User, on_delete=models.CASCADE, related_name="given_reviews")
    reviewee = models.ForeignKey(User, on_delete=models.CASCADE, related_name="received_reviews")
    rating = models.PositiveSmallIntegerField()
    comment = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-id"]

