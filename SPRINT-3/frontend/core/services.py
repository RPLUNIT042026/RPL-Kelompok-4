"""Layanan query ORM, validasi form, dan pembentuk konteks halaman BorrowMate."""
import datetime as dt

from django.contrib.auth import authenticate
from django.db.models import Count, Q

from core import ui_data
from core.models import Category, Item, Review, Transaction, User, fmt_date, fmt_period

MAX_LOAN_DAYS = 7  # BR-04
CONDITIONS = ["Baru", "Sangat baik", "Baik", "Cukup"]
ALLOWED_PHOTO_TYPES = ("image/jpeg", "image/png")
MAX_PHOTO_BYTES = 2 * 1024 * 1024

STATUS_FILTERS = [
    ("", "Semua"), ("diajukan", "Diajukan"), ("disetujui", "Disetujui"),
    ("dipinjam", "Dipinjam"), ("menunggu_konfirmasi", "Menunggu konfirmasi"), ("selesai", "Selesai"),
]
HISTORY_FILTERS = [("", "Semua"), ("selesai", "Selesai"), ("ditolak", "Ditolak"), ("dibatalkan", "Dibatalkan")]

FLOW = [
    ("diajukan", "Pengajuan dikirim"),
    ("disetujui", "Disetujui pemilik"),
    ("dipinjam", "Serah-terima dikonfirmasi"),
    ("menunggu_konfirmasi", "Peminjam menandai dikembalikan"),
    ("selesai", "Pemilik mengonfirmasi penerimaan"),
]

ACTION_MESSAGES = {
    "setujui": "Permintaan disetujui. Peminjam akan diberi tahu.",
    "tolak": "Permintaan ditolak. Peminjam akan diberi tahu.",
    "batalkan": "Pengajuan dibatalkan.",
    "serah_terima": "Serah-terima dikonfirmasi. Status menjadi Dipinjam.",
    "tandai_kembali": "Barang ditandai dikembalikan. Menunggu konfirmasi pemilik.",
    "konfirmasi_kembali": "Pengembalian dikonfirmasi. Transaksi selesai dan barang kembali tersedia.",
}


def _annotate_item(item, user=None):
    item.is_owner = bool(user and user.is_authenticated and item.owner_id == user.id)
    return item


def _annotate_tx(tx, user):
    uid = user.id if user and user.is_authenticated else None
    tx.is_mine_as_borrower = tx.borrower_id == uid
    tx.is_mine_as_owner = tx.item.owner_id == uid
    return tx


def get_item(pk, user=None):
    item = Item.objects.select_related("owner", "category").prefetch_related("images").filter(pk=pk).first()
    return _annotate_item(item, user) if item else None


def get_transaction(pk, user=None):
    tx = Transaction.objects.select_related("item__owner", "item__category", "borrower").filter(pk=pk).first()
    return _annotate_tx(tx, user) if tx else None


# ---------------------------------------------------------------- katalog
def search_items(keyword="", category_id=None, only_available=False, user=None):
    qs = Item.objects.select_related("owner", "category").prefetch_related("images")
    if category_id:
        qs = qs.filter(category_id=category_id)
    if only_available:
        qs = qs.filter(is_available=True)
    if keyword:
        qs = qs.filter(Q(title__icontains=keyword) | Q(description__icontains=keyword))
    return [_annotate_item(it, user) for it in qs]


def catalog_context(q="", category="", only_available=False, user=None):
    try:
        cat_id = int(category) if category else None
    except ValueError:
        cat_id = None
    items = search_items(q.strip(), cat_id, only_available, user)
    return {
        "active": "katalog", "q": q, "category": cat_id, "only_available": only_available,
        "categories": Category.objects.all(), "items": items,
        "has_filter": bool(q.strip() or cat_id or only_available),
    }


def item_detail_context(pk, user=None):
    item = get_item(pk, user)
    if not item:
        return None
    imgs = list(item.images.all())
    photos = [{"n": i, "url": img.file.url} for i, img in enumerate(imgs, 1)] or [{"n": 1, "url": None}]
    return {"active": "katalog", "item": item, "photos": photos}


# ---------------------------------------------------------------- pengajuan
def _parse_date(value):
    try:
        return dt.date.fromisoformat(value)
    except (TypeError, ValueError):
        return None


def validate_request_form(post, item):
    errors, cleaned = {}, {}
    start, end = _parse_date(post.get("start_date")), _parse_date(post.get("end_date"))
    purpose = (post.get("purpose") or "").strip()
    today = dt.date.today()

    if not start:
        errors["start_date"] = "Tanggal mulai wajib diisi."
    elif start < today:
        errors["start_date"] = "Tanggal mulai tidak boleh sebelum hari ini."
    if not end:
        errors["end_date"] = "Tanggal kembali wajib diisi."
    if start and end:
        if end <= start:
            errors["end_date"] = "Tanggal kembali harus setelah tanggal pinjam."
        elif (end - start).days > MAX_LOAN_DAYS:
            errors["end_date"] = f"Durasi peminjaman maksimal {MAX_LOAN_DAYS} hari."
    if not purpose:
        errors["purpose"] = "Tujuan penggunaan wajib diisi."
    if start and end and "start_date" not in errors and "end_date" not in errors:
        conflict = Transaction.objects.filter(
            item=item, status__in=Transaction.ACTIVE_STATUSES, start_date__lte=end, end_date__gte=start,
        ).first()
        if conflict:
            errors["conflict"] = f"{item.title} sudah dipinjam pada {fmt_period(conflict.start_date, conflict.end_date)}. Pilih tanggal lain."
            errors["start_date"] = "Jadwal bentrok dengan peminjaman lain."
    cleaned.update(start_date=start, end_date=end, purpose=purpose)
    return errors, cleaned


def request_form_context(pk, user=None, form=None, errors=None):
    item = get_item(pk, user)
    if not item:
        return None
    return {
        "active": "katalog", "item": item, "form": form or {}, "errors": errors or {},
        "today": dt.date.today().isoformat(), "max_days": MAX_LOAN_DAYS,
    }


# ---------------------------------------------------------------- daftar transaksi
def my_requests_context(user, status=""):
    qs = Transaction.objects.select_related("item__owner", "item__category", "borrower").filter(borrower=user)
    if status:
        qs = qs.filter(status=status)
    return {"active": "peminjaman", "transactions": [_annotate_tx(t, user) for t in qs], "status": status, "status_filters": STATUS_FILTERS}


def incoming_context(user):
    qs = Transaction.objects.select_related("item__owner", "item__category", "borrower").filter(item__owner=user, status="diajukan")
    return {"active": "permintaan", "transactions": [_annotate_tx(t, user) for t in qs]}


def history_context(user, status=""):
    qs = Transaction.objects.select_related("item__owner", "item__category", "borrower").filter(
        Q(borrower=user) | Q(item__owner=user), status__in=Transaction.FINAL_STATUSES,
    )
    if status:
        qs = qs.filter(status=status)
    return {"active": "riwayat", "transactions": [_annotate_tx(t, user) for t in qs], "status": status, "status_filters": HISTORY_FILTERS}


# ---------------------------------------------------------------- barang saya
def my_items_context(user):
    active_ids = set(
        Transaction.objects.filter(item__owner=user, status__in=Transaction.ACTIVE_STATUSES).values_list("item_id", flat=True)
    )
    items = []
    for it in Item.objects.select_related("owner", "category").prefetch_related("images").filter(owner=user):
        it.on_loan = it.id in active_ids
        items.append(_annotate_item(it, user))
    return {"active": "barang", "items": items}


def validate_item_form(post, files, is_create):
    errors = {}
    for field, msg in (
        ("title", "Nama barang wajib diisi."), ("description", "Deskripsi wajib diisi."),
        ("category", "Pilih kategori."), ("condition", "Pilih kondisi barang."),
        ("pickup_location", "Lokasi pengambilan wajib diisi."),
    ):
        if not (post.get(field) or "").strip():
            errors[field] = msg
    photos = [f for f in files if getattr(f, "name", "")]
    if is_create and not photos:
        errors["photos"] = "Unggah minimal 1 foto barang."
    for f in photos:
        if getattr(f, "content_type", "") not in ALLOWED_PHOTO_TYPES or getattr(f, "size", 0) > MAX_PHOTO_BYTES:
            errors["photos"] = "Format atau ukuran foto tidak sesuai. Gunakan JPG atau PNG, maksimal 2 MB per foto."
            break
    return errors


def item_form_context(user, pk=None, form=None, errors=None):
    item = None
    if pk is not None:
        item = get_item(pk, user)
        if not item or not item.is_owner:
            return None
    if form:
        values = form
    elif item:
        values = {
            "title": item.title, "description": item.description, "category": item.category.name,
            "condition": item.condition, "pickup_location": item.pickup_location,
            "borrowing_rules": item.borrowing_rules_text,
        }
    else:
        values = {}
    photos = [{"n": i, "url": img.file.url} for i, img in enumerate(item.images.all(), 1)] if item else []
    return {
        "active": "barang", "item": item, "is_edit": item is not None, "form": values, "errors": errors or {},
        "category_names": list(Category.objects.values_list("name", flat=True)), "conditions": CONDITIONS,
        "photos": photos,
    }


# ---------------------------------------------------------------- detail transaksi
def timeline(tx):
    s, start, end = tx.status, tx.start_date, tx.end_date
    created = tx.created_at.date() if tx.created_at else start - dt.timedelta(days=3)
    if s in ("ditolak", "dibatalkan"):
        verb = "Ditolak oleh pemilik" if s == "ditolak" else "Dibatalkan"
        return [
            {"label": "Pengajuan dikirim", "date": fmt_date(created), "done": True},
            {"label": verb, "date": fmt_date(tx.updated_at.date()), "done": True},
        ]
    idx = [k for k, _ in FLOW].index(s)
    dates = [created, tx.updated_at.date(), start, end, end]
    return [{"label": label, "date": fmt_date(dates[i]) if i <= idx else "Belum terjadi", "done": i <= idx}
            for i, (_, label) in enumerate(FLOW)]


def transaction_actions(status, role, has_review=False):
    def a(key, label, style="primary", kind="post"):
        return {"key": key, "label": label, "style": style, "kind": kind}

    owner = role == "pemilik"
    if status == "diajukan":
        return ([a("setujui", "Setujui"), a("tolak", "Tolak", "warn")] if owner else [a("batalkan", "Batalkan pengajuan", "warn")]), ""
    if status == "disetujui":
        return [a("serah_terima", "Konfirmasi serah-terima"), a("batalkan", "Batalkan", "warn")], ""
    if status == "dipinjam":
        return ([], "Pantau jadwal pengembalian. Penanda Terlambat muncul otomatis bila lewat jadwal.") if owner else ([a("tandai_kembali", "Tandai dikembalikan")], "")
    if status == "menunggu_konfirmasi":
        return ([a("konfirmasi_kembali", "Konfirmasi penerimaan")], "") if owner else ([], "Menunggu konfirmasi pemilik.")
    if status == "selesai":
        return ([], "Anda sudah memberi ulasan untuk transaksi ini.") if has_review else ([a("ulasan", "Beri ulasan", "primary", "link")], "")
    return [], "Tidak ada aksi untuk status ini."


def transaction_context(pk, user):
    tx = get_transaction(pk, user)
    if not tx or (not tx.is_mine_as_owner and not tx.is_mine_as_borrower and not user.is_admin):
        return None
    role = "pemilik" if tx.is_mine_as_owner else "peminjam"
    actions, note = transaction_actions(tx.status, role, has_review=hasattr(tx, "review"))
    return {"active": "peminjaman", "tx": tx, "role": role, "actions": actions, "action_note": note, "events": timeline(tx)}


# ---------------------------------------------------------------- ulasan & profil
def review_context(pk, user, form=None, errors=None):
    tx = get_transaction(pk, user)
    if not tx or (not tx.is_mine_as_owner and not tx.is_mine_as_borrower):
        return None
    return {
        "active": "riwayat", "tx": tx, "form": form or {}, "errors": errors or {},
        "can_review": tx.status == "selesai" and not hasattr(tx, "review"),
        "rating_labels": [{"n": n, "key": str(n), "label": l} for n, l in ((5, "Sangat baik"), (4, "Baik"), (3, "Cukup"), (2, "Kurang"), (1, "Buruk"))],
    }


def validate_review(post):
    return {} if post.get("rating") in ("1", "2", "3", "4", "5") else {"rating": "Pilih penilaian bintang 1 sampai 5."}


def profile_context(user, form=None, errors=None):
    revs = Review.objects.select_related("reviewer").filter(reviewee=user)
    ratings = [r.rating for r in revs]
    reviews = [{"from_name": r.reviewer.full_name, "rating": r.rating, "text": r.comment} for r in revs]
    avg = f"{sum(ratings) / len(ratings):.1f}".replace(".", ",") if ratings else "0,0"
    return {
        "active": "profil", "form": form or user, "errors": errors or {}, "reviews": reviews,
        "rating_avg": avg, "rating_count": len(ratings),
        "initials": "".join(p[0] for p in user.full_name.split()[:2]).upper() or "BM",
    }


def validate_profile(post, user):
    errors = {}
    if not (post.get("full_name") or "").strip():
        errors["full_name"] = "Nama lengkap wajib diisi."
    email = (post.get("email") or "").strip()
    if not email or "@" not in email:
        errors["email"] = "Masukkan alamat email yang valid."
    elif User.objects.filter(email__iexact=email).exclude(pk=user.pk).exists():
        errors["email"] = "Email sudah digunakan oleh akun lain."
    return errors


# ---------------------------------------------------------------- auth
def authenticate_identifier(request, identifier, password):
    errors = {}
    ident = (identifier or "").strip()
    if not ident:
        errors["identifier"] = "NIM atau email wajib diisi."
    if not password:
        errors["password"] = "Kata sandi wajib diisi."
    if errors:
        return None, errors

    candidate = User.objects.filter(Q(nim=ident) | Q(email__iexact=ident)).first()
    if not candidate:
        return None, {"form": "NIM/email atau kata sandi tidak sesuai."}
    if not candidate.is_active:
        return None, {"form": "Akun ini sedang dinonaktifkan oleh admin."}
    user = authenticate(request, username=candidate.username, password=password)
    if user is None:
        return None, {"form": "NIM/email atau kata sandi tidak sesuai."}
    return user, {}


def validate_register(post):
    errors = {}
    if not (post.get("full_name") or "").strip():
        errors["full_name"] = "Nama lengkap wajib diisi."
    nim = (post.get("nim") or "").strip()
    if not nim.isdigit():
        errors["nim"] = "NIM wajib diisi dengan angka."
    elif User.objects.filter(nim=nim).exists():
        errors["nim"] = "NIM sudah terdaftar."
    email = (post.get("email") or "").strip()
    if not email or "@" not in email:
        errors["email"] = "Masukkan alamat email yang valid."
    elif User.objects.filter(email__iexact=email).exists():
        errors["email"] = "Email sudah terdaftar."
    if len(post.get("password") or "") < 8:
        errors["password"] = "Kata sandi minimal 8 karakter."
    return errors


# ---------------------------------------------------------------- admin
def admin_dashboard_context():
    rows = Transaction.objects.values("status").annotate(n=Count("id"))
    counts = {k: 0 for k in ui_data.STATUS}
    for r in rows:
        if r["status"] in counts:
            counts[r["status"]] = r["n"]
    total = sum(counts.values()) or 1
    per_status = [{"key": k, "count": v, "percent": round(v * 100 / total)} for k, v in counts.items()]
    return {
        "active": "admin", "admin_tab": "dashboard",
        "stats": {"user_total": User.objects.count(), "item_total": Item.objects.count(), "tx_total": Transaction.objects.count()},
        "per_status": per_status,
    }


def admin_categories_context(form=None, errors=None):
    cats = Category.objects.annotate(item_count=Count("items"))
    return {"active": "admin", "admin_tab": "kategori", "categories": cats, "form": form or {}, "errors": errors or {}}


def admin_moderation_context(tab="akun"):
    tab = tab if tab in ("akun", "barang") else "akun"
    return {
        "active": "admin", "admin_tab": "moderasi", "tab": tab,
        "users": User.objects.exclude(role="admin").order_by("full_name"),
        "items": Item.objects.select_related("owner", "category").all(),
    }
