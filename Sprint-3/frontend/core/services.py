"""Query, validasi, dan operasi domain BorrowMate (ORM).

Bentuk konteks yang dikembalikan sama dengan versi data contoh Sprint 3 sehingga
template tetap berfungsi. Aturan status ada di `core.workflow`.
"""
import datetime as dt

from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from django.core.validators import validate_email
from django.db import transaction as db_transaction
from django.db.models import Avg, Count, Exists, Max, OuterRef, Q
from django.utils import timezone

from core import notifications, ui_data, workflow
from core.models import Category, Item, ItemImage, Notification, Review, Transaction, TransactionEvent
from core.utils import fmt_date, fmt_datetime, fmt_period, parse_iso_date

User = get_user_model()

MAX_LOAN_DAYS = 7  # BR-04
ALLOWED_PHOTO_TYPES = ("image/jpeg", "image/png")
MAX_PHOTO_BYTES = 2 * 1024 * 1024

STATUS_FILTERS = [("", "Semua"), ("diajukan", "Diajukan"), ("disetujui", "Disetujui"), ("dipinjam", "Dipinjam"),
                  ("menunggu_konfirmasi", "Menunggu konfirmasi"), ("selesai", "Selesai")]
HISTORY_FILTERS = [("", "Semua"), ("selesai", "Selesai"), ("ditolak", "Ditolak"), ("dibatalkan", "Dibatalkan")]


def today():
    return timezone.localdate()


# ================================================================ barang
def _items():
    """Item beserta pemilik, kategori, foto, dan penanda `on_loan` (sedang di tangan peminjam)."""
    on_loan = Transaction.objects.filter(item=OuterRef("pk"), status__in=workflow.ON_LOAN)
    return (Item.objects.select_related("owner", "category").prefetch_related("images")
            .annotate(on_loan=Exists(on_loan), photo_count=Count("images", distinct=True)))


def _mark_owner(items, user):
    for it in items:
        it.is_owner = it.owner_id == user.id
    return items


def catalog_context(user, q="", category="", only_available=False):
    """CatalogService.searchItems(keyword, categoryId, onlyAvailable)."""
    try:
        cat_id = int(category) if category else None
    except ValueError:
        cat_id = None
    qs = _items().filter(is_active=True, is_available=True)
    if q:
        qs = qs.filter(Q(title__icontains=q) | Q(description__icontains=q))
    if cat_id:
        qs = qs.filter(category_id=cat_id)
    if only_available:
        qs = qs.filter(on_loan=False)
    items = _mark_owner(list(qs), user)
    return {"active": "katalog", "q": q, "category": cat_id, "only_available": only_available,
            "categories": list(Category.objects.all()), "items": items,
            "has_filter": bool(q or cat_id or only_available)}


def item_detail_context(user, pk):
    item = _items().filter(pk=pk).first()
    if not item:
        return None
    if not item.is_active and item.owner_id != user.id and not user.is_admin:
        return None
    item.is_owner = item.owner_id == user.id
    return {"active": "katalog", "item": item, "photos": list(item.images.all())}


def my_items_context(user):
    items = list(_items().filter(owner=user).annotate(tx_count=Count("transactions", distinct=True)))
    for it in items:
        it.can_delete = it.tx_count == 0
        it.delete_reason = "" if it.can_delete else "Barang yang punya transaksi tidak dapat dihapus. Sembunyikan saja."
    return {"active": "barang", "items": items}


# ---------------------------------------------------------------- formulir barang
def _valid_image(f):
    if getattr(f, "content_type", "") not in ALLOWED_PHOTO_TYPES or f.size > MAX_PHOTO_BYTES:
        return False
    try:
        from PIL import Image
        f.seek(0)
        Image.open(f).verify()  # memastikan berkas benar-benar gambar, bukan sekadar berekstensi gambar
        f.seek(0)
        return True
    except Exception:
        return False


def validate_item_form(post, files, existing_count=0, delete_ids=()):
    """UC-10 alur 4a (data wajib) dan 4b (foto tidak sesuai). Foto minimal 1 secara total."""
    errors = {}
    for field, msg in (("title", "Nama barang wajib diisi."), ("description", "Deskripsi wajib diisi."),
                       ("category", "Pilih kategori."), ("condition", "Pilih kondisi barang."),
                       ("pickup_location", "Lokasi pengambilan wajib diisi.")):
        if not (post.get(field) or "").strip():
            errors[field] = msg
    cat = (post.get("category") or "").strip()
    if cat and not Category.objects.filter(name=cat).exists():
        errors["category"] = "Kategori tidak ditemukan."
    cond = (post.get("condition") or "").strip()
    if cond and cond not in dict(Item.CONDITION_CHOICES):
        errors["condition"] = "Pilih kondisi yang tersedia."
    photos = [f for f in files if getattr(f, "name", "")]
    if existing_count - len(delete_ids) + len(photos) < 1:
        errors["photos"] = "Unggah minimal 1 foto barang."
    for f in photos:
        if not _valid_image(f):
            errors["photos"] = "Format atau ukuran foto tidak sesuai. Gunakan JPG atau PNG, maksimal 2 MB per foto."
            break
    return errors


def item_form_context(user, pk=None, form=None, errors=None):
    item = None
    if pk is not None:
        item = _items().filter(pk=pk, owner=user).first()
        if not item:
            return None
    if form:
        values = form
    elif item:
        values = {"title": item.title, "description": item.description, "category": item.category.name,
                  "condition": item.condition, "pickup_location": item.pickup_location,
                  "borrowing_rules": item.borrowing_rules}
    else:
        values = {}
    return {"active": "barang", "item": item, "is_edit": item is not None, "form": values, "errors": errors or {},
            "category_names": [c.name for c in Category.objects.all()],
            "conditions": [c for c, _ in Item.CONDITION_CHOICES],
            "photos": list(item.images.all()) if item else []}


def save_item(user, post, files, item=None, delete_ids=()):
    """Simpan barang dan fotonya (UC-10). Foto pertama menjadi foto utama bila belum ada."""
    new_files = [f for f in files if getattr(f, "name", "")]
    with db_transaction.atomic():
        data = {"category": Category.objects.get(name=post["category"].strip()),
                "title": post["title"].strip(), "description": post["description"].strip(),
                "condition": post["condition"].strip(), "pickup_location": post["pickup_location"].strip(),
                "borrowing_rules": (post.get("borrowing_rules") or "").strip()}
        if item is None:
            item = Item.objects.create(owner=user, **data)
        else:
            for k, v in data.items():
                setattr(item, k, v)
            item.save()
        if delete_ids:
            item.images.filter(pk__in=delete_ids).delete()  # menjalankan sinyal penghapus berkas
        last = item.images.aggregate(m=Max("sort_order"))["m"] or 0
        for n, f in enumerate(new_files, start=last + 1):
            ItemImage.objects.create(item=item, image=f, sort_order=n)
        imgs = list(item.images.all())
        if imgs and not any(i.is_primary for i in imgs):
            imgs[0].is_primary = True
            imgs[0].save(update_fields=["is_primary"])
    return item


# ================================================================ pengajuan
def request_blocker(user, item):
    """Alasan pengajuan tidak boleh dilakukan, atau None."""
    if item.owner_id == user.id:  # BR-02
        return "Anda tidak dapat meminjam barang milik sendiri."
    if not item.is_active or not item.is_available:
        return "Barang ini sedang tidak tersedia."
    return None


def find_conflict(item, start, end, exclude_pk=None):
    """Peminjaman lain yang sudah memblokir jadwal pada rentang ini (BR-05, NFR-07)."""
    qs = Transaction.objects.filter(item=item, status__in=workflow.BLOCKING, start_date__lte=end, end_date__gte=start)
    if exclude_pk:
        qs = qs.exclude(pk=exclude_pk)
    return qs.first()


def validate_request_form(post, item):
    """BR-03 (kembali setelah pinjam), BR-04 (maks. 7 hari), BR-05 (tanpa bentrok)."""
    errors = {}
    start, end = parse_iso_date(post.get("start_date")), parse_iso_date(post.get("end_date"))
    purpose = (post.get("purpose") or "").strip()
    if not start:
        errors["start_date"] = "Tanggal mulai wajib diisi."
    elif start < today():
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
        other = find_conflict(item, start, end)
        if other:
            errors["conflict"] = f"{item.title} sudah dipinjam pada {fmt_period(other.start_date, other.end_date)}. Pilih tanggal lain."
            errors["start_date"] = "Jadwal bentrok dengan peminjaman lain."
    return errors, {"start_date": start, "end_date": end, "purpose": purpose}


def request_form_context(user, pk, form=None, errors=None):
    item = _items().filter(pk=pk).first()
    if not item:
        return None
    item.is_owner = item.owner_id == user.id
    return {"active": "katalog", "item": item, "form": form or {}, "errors": errors or {},
            "today": today().isoformat(), "max_days": MAX_LOAN_DAYS}


def create_request(user, item, cleaned):
    """Simpan pengajuan berstatus Diajukan. Cek bentrok diulang di dalam transaksi database."""
    with db_transaction.atomic():
        if find_conflict(item, cleaned["start_date"], cleaned["end_date"]):
            return None
        tx = Transaction.objects.create(item=item, borrower=user, start_date=cleaned["start_date"],
                                        end_date=cleaned["end_date"], purpose=cleaned["purpose"])
        TransactionEvent.objects.create(transaction=tx, status="diajukan", actor=user)
        notifications.notify_new_request(tx)
    return tx


# ================================================================ daftar transaksi
def _tx_qs():
    return Transaction.objects.select_related("item__owner", "item__category", "borrower").prefetch_related("item__images")


def _decorate(txs, user):
    for t in txs:
        t.is_mine_as_borrower = t.borrower_id == user.id
        t.is_mine_as_owner = t.item.owner_id == user.id
    return txs


def my_requests_context(user, status=""):
    qs = _tx_qs().filter(borrower=user)
    if status in workflow.STATUS_LABELS:
        qs = qs.filter(status=status)
    return {"active": "peminjaman", "transactions": _decorate(list(qs), user), "status": status,
            "status_filters": STATUS_FILTERS}


def incoming_context(user):
    qs = _tx_qs().filter(item__owner=user, status="diajukan")
    return {"active": "permintaan", "transactions": _decorate(list(qs), user)}


def history_context(user, status=""):
    qs = _tx_qs().filter(status__in=workflow.FINAL).filter(Q(borrower=user) | Q(item__owner=user))
    if status in workflow.FINAL:
        qs = qs.filter(status=status)
    return {"active": "riwayat", "transactions": _decorate(list(qs), user), "status": status,
            "status_filters": HISTORY_FILTERS}


# ================================================================ detail transaksi
def role_of(user, tx):
    if tx.item.owner_id == user.id:
        return workflow.PEMILIK
    if tx.borrower_id == user.id:
        return workflow.PEMINJAM
    return "pengamat"


def get_transaction_for(user, pk):
    """Transaksi hanya terlihat oleh pemilik, peminjam, dan admin."""
    tx = _tx_qs().filter(pk=pk).first()
    if not tx:
        return None
    if tx.borrower_id != user.id and tx.item.owner_id != user.id and not user.is_admin:
        return None
    return tx


def transaction_context(user, pk):
    tx = get_transaction_for(user, pk)
    if not tx:
        return None
    _decorate([tx], user)
    role = role_of(user, tx)
    actions, note = workflow.actions_for(tx.status, role)
    events = [(e.status, fmt_date(timezone.localtime(e.created_at).date())) for e in tx.events.all()]
    return {"active": "peminjaman", "tx": tx, "role": role, "actions": actions, "action_note": note,
            "events": workflow.build_timeline(tx.status, events)}


def apply_action(user, pk, action, note=""):
    """Jalankan satu aksi state machine. Mengembalikan (berhasil, pesan)."""
    if action not in workflow.ACTIONS:
        return False, "Aksi tidak dikenal."
    with db_transaction.atomic():
        # CATATAN PostgreSQL: tambahkan .select_for_update() agar dua klik bersamaan tidak saling menimpa.
        tx = Transaction.objects.select_related("item__owner").filter(pk=pk).first()
        if not tx or (tx.borrower_id != user.id and tx.item.owner_id != user.id):
            return False, "Transaksi tidak ditemukan."
        new_status = workflow.next_status(action, tx.status, role_of(user, tx))
        if new_status is None:
            return False, "Aksi ini tidak tersedia untuk status atau peran Anda."
        if action == "setujui" and find_conflict(tx.item, tx.start_date, tx.end_date, exclude_pk=tx.pk):
            return False, "Jadwal sudah terisi permintaan lain yang disetujui lebih dulu."  # UC-11 alur 4a
        tx.status = new_status
        if new_status == "selesai":
            tx.returned_at = today()
        if note and new_status in ("ditolak", "dibatalkan"):
            tx.decision_note = note[:255]
        tx.save()
        TransactionEvent.objects.create(transaction=tx, status=new_status, actor=user, note=note[:255])
        notifications.notify_action(tx, action, user)
    return True, workflow.ACTION_MESSAGES[action]


def expire_stale_requests(days=2):
    """BR-06: pengajuan yang tidak diproses pemilik dalam `days` hari otomatis dibatalkan."""
    cutoff = timezone.now() - dt.timedelta(days=days)
    count = 0
    for tx in Transaction.objects.filter(status="diajukan", created_at__lt=cutoff).select_related("item__owner", "borrower"):
        tx.status = "dibatalkan"
        tx.decision_note = "Kedaluwarsa: tidak diproses pemilik dalam 2 hari."
        tx.save()
        TransactionEvent.objects.create(transaction=tx, status="dibatalkan", note=tx.decision_note)
        notifications.notify_expired(tx)
        count += 1
    return count


# ================================================================ ulasan
RATING_LABELS = [{"n": n, "key": str(n), "label": label}
                 for n, label in ((5, "Sangat baik"), (4, "Baik"), (3, "Cukup"), (2, "Kurang"), (1, "Buruk"))]


def review_context(user, pk, form=None, errors=None):
    tx = get_transaction_for(user, pk)
    if not tx or role_of(user, tx) == "pengamat":
        return None
    already = Review.objects.filter(transaction=tx, reviewer=user).exists()
    return {"active": "riwayat", "tx": tx, "form": form or {}, "errors": errors or {},
            "can_review": tx.status == "selesai" and not already,  # BR-07
            "already_reviewed": already, "rating_labels": RATING_LABELS}


def validate_review(post):
    if post.get("rating") not in ("1", "2", "3", "4", "5"):
        return {"rating": "Pilih penilaian bintang 1 sampai 5."}
    return {}


def create_review(user, tx, post):
    reviewee = tx.borrower if tx.item.owner_id == user.id else tx.item.owner
    review = Review.objects.create(transaction=tx, reviewer=user, reviewee=reviewee,
                                   rating=int(post["rating"]), comment=(post.get("comment") or "").strip())
    notifications.notify_review(review)
    return review


# ================================================================ akun
def validate_login(post):
    errors = {}
    if not (post.get("identifier") or "").strip():
        errors["identifier"] = "NIM atau email wajib diisi."
    if not post.get("password"):
        errors["password"] = "Kata sandi wajib diisi."
    return errors


def find_inactive_user(identifier, password):
    """True bila akun ada, kata sandi benar, tetapi dinonaktifkan admin (UC-02 alur 3b)."""
    ident = (identifier or "").strip()
    user = User.objects.filter(Q(username__iexact=ident) | Q(email__iexact=ident) | Q(nim__iexact=ident)).first()
    return bool(user and not user.is_active and user.check_password(password))


def _email_error(email):
    try:
        validate_email(email)
    except ValidationError:
        return "Masukkan alamat email yang valid."
    return None


def validate_register(post):
    """FR-01, BR-01, NFR-01."""
    errors = {}
    if not (post.get("full_name") or "").strip():
        errors["full_name"] = "Nama lengkap wajib diisi."
    nim = (post.get("nim") or "").strip()
    if not nim.isdigit():
        errors["nim"] = "NIM wajib diisi dengan angka."
    elif User.objects.filter(Q(nim=nim) | Q(username__iexact=nim)).exists():
        errors["nim"] = "NIM ini sudah terdaftar."
    email = (post.get("email") or "").strip()
    if _email_error(email):
        errors["email"] = _email_error(email)
    elif User.objects.filter(email__iexact=email).exists():
        errors["email"] = "Email ini sudah terdaftar."
    try:
        validate_password(post.get("password") or "")
    except ValidationError as exc:
        errors["password"] = " ".join(exc.messages)
    return errors


def create_user(post):
    nim = post["nim"].strip()
    return User.objects.create_user(username=nim, nim=nim, email=post["email"].strip(),
                                    password=post["password"], full_name=post["full_name"].strip())


def profile_form(user):
    return {"full_name": user.full_name, "nim": user.nim or "-", "email": user.email, "phone_number": user.phone_number}


def profile_context(user, form=None, errors=None):
    qs = Review.objects.filter(reviewee=user).select_related("reviewer")
    agg = qs.aggregate(avg=Avg("rating"), n=Count("id"))
    avg = agg["avg"]
    name = user.display_name
    return {"active": "profil", "form": form or profile_form(user), "errors": errors or {},
            "reviews": [{"from_name": r.reviewer.display_name, "rating": r.rating, "text": r.comment or "Tanpa komentar."}
                        for r in qs[:3]],
            "rating_avg": f"{avg:.1f}".replace(".", ",") if avg else "", "rating_count": agg["n"],
            "initials": "".join(p[0] for p in name.split()[:2]).upper() or "?"}


def validate_profile(post, user):
    errors = {}
    if not (post.get("full_name") or "").strip():
        errors["full_name"] = "Nama lengkap wajib diisi."
    email = (post.get("email") or "").strip()
    if _email_error(email):
        errors["email"] = _email_error(email)
    elif User.objects.filter(email__iexact=email).exclude(pk=user.pk).exists():
        errors["email"] = "Email ini sudah dipakai akun lain."
    return errors


def update_profile(user, post):
    user.full_name = post["full_name"].strip()
    user.email = post["email"].strip()
    user.phone_number = (post.get("phone_number") or "").strip()
    user.save(update_fields=["full_name", "email", "phone_number"])


# ================================================================ admin
def admin_dashboard_context():
    counts = {k: 0 for k in ui_data.STATUS}
    for row in Transaction.objects.values("status").annotate(n=Count("id")):
        counts[row["status"]] = row["n"]
    total = sum(counts.values())
    per_status = [{"key": k, "count": v, "percent": round(v * 100 / (total or 1))} for k, v in counts.items()]
    return {"active": "admin", "admin_tab": "dashboard",
            "stats": {"user_total": User.objects.count(), "item_total": Item.objects.count(), "tx_total": total},
            "per_status": per_status}


def admin_categories_context(form=None, errors=None):
    cats = list(Category.objects.annotate(item_count=Count("items")))
    for c in cats:
        c.field_id = f"edit-name-{c.pk}"
    return {"active": "admin", "admin_tab": "kategori", "categories": cats, "form": form or {}, "errors": errors or {}}


def validate_category(name, exclude_pk=None):
    name = (name or "").strip()
    if not name:
        return {"name": "Nama kategori wajib diisi."}
    qs = Category.objects.filter(name__iexact=name)
    if exclude_pk:
        qs = qs.exclude(pk=exclude_pk)
    return {"name": "Nama kategori sudah ada."} if qs.exists() else {}


def admin_moderation_context(tab="akun"):
    tab = tab if tab in ("akun", "barang") else "akun"
    return {"active": "admin", "admin_tab": "moderasi", "tab": tab,
            "users": list(User.objects.filter(is_staff=False).order_by("full_name", "username")),
            "items": list(Item.objects.select_related("owner", "category"))}


# ================================================================ notifikasi
def unread_count(user):
    return Notification.objects.filter(recipient=user, is_read=False).count()


def notifications_context(user):
    items = list(Notification.objects.filter(recipient=user)[:50])
    for n in items:
        n.when = fmt_datetime(timezone.localtime(n.created_at))
    return {"active": "notifikasi", "notifications": items, "unread_total": unread_count(user)}


def mark_all_read(user):
    return Notification.objects.filter(recipient=user, is_read=False).update(is_read=True)
