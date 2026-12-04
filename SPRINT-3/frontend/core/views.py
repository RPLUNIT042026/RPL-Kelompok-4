"""Views BorrowMate terhubung dengan database SQLite dan autentikasi Django."""
from django.contrib import messages
from django.contrib.auth import login, logout
from django.contrib.auth.decorators import login_required
from django.core.exceptions import PermissionDenied
from django.http import Http404
from django.shortcuts import get_object_or_404, redirect, render
from django.urls import reverse
from django.utils.text import slugify
from django.views.decorators.http import require_POST

from core import services
from core.models import Category, Item, ItemImage, Review, Transaction, User


def _need(ctx):
    if ctx is None:
        raise Http404("Data tidak ditemukan.")
    return ctx


def _need_admin(user):
    if not user.is_authenticated or not user.is_admin:
        raise PermissionDenied


# ------------------------------------------------------------------ akun
def login_view(request):
    if request.user.is_authenticated:
        return redirect("catalog")
    form, errors = {}, {}
    if request.method == "POST":
        form = {"identifier": request.POST.get("identifier", "")}
        user, errors = services.authenticate_identifier(request, form["identifier"], request.POST.get("password", ""))
        if user:
            login(request, user)
            messages.success(request, f"Selamat datang kembali, {user.full_name}.")
            return redirect(request.GET.get("next") or "catalog")
    return render(request, "core/login.html", {"form": form, "errors": errors})


def register_view(request):
    form, errors = {}, {}
    if request.method == "POST":
        form = {k: request.POST.get(k, "").strip() for k in ("full_name", "nim", "email")}
        errors = services.validate_register(request.POST)
        if not errors:
            User.objects.create_user(
                username=form["nim"],
                password=request.POST.get("password", ""),
                full_name=form["full_name"],
                nim=form["nim"],
                email=form["email"],
            )
            messages.success(request, "Registrasi berhasil. Silakan masuk dengan akun Anda.")
            return redirect("login")
    return render(request, "core/register.html", {"form": form, "errors": errors})


@require_POST
def logout_view(request):
    logout(request)
    messages.info(request, "Anda sudah keluar.")
    return redirect("login")


@login_required
def profile_view(request):
    form, errors = None, None
    if request.method == "POST":
        form = {
            "full_name": request.POST.get("full_name", "").strip(),
            "email": request.POST.get("email", "").strip(),
            "phone_number": request.POST.get("phone_number", "").strip(),
            "nim": request.user.nim,
        }
        errors = services.validate_profile(request.POST, request.user)
        if not errors:
            request.user.full_name = form["full_name"]
            request.user.email = form["email"]
            request.user.phone_number = form["phone_number"]
            request.user.save(update_fields=["full_name", "email", "phone_number"])
            messages.success(request, "Profil berhasil diperbarui.")
            return redirect("profile")
    return render(request, "core/profile.html", services.profile_context(request.user, form, errors))


# ------------------------------------------------------------------ katalog dan peminjaman
def catalog_view(request):
    ctx = services.catalog_context(
        request.GET.get("q", ""),
        request.GET.get("kategori", ""),
        request.GET.get("tersedia") == "1",
        request.user,
    )
    return render(request, "core/catalog.html", ctx)


def item_detail_view(request, pk):
    return render(request, "core/item_detail.html", _need(services.item_detail_context(pk, request.user)))


@login_required
def request_create_view(request, pk):
    ctx = _need(services.request_form_context(pk, request.user))
    item = ctx["item"]
    if item.is_owner:  # BR-02
        messages.error(request, "Anda tidak dapat meminjam barang milik sendiri.")
        return redirect("item_detail", pk=pk)
    if not item.is_available:
        messages.error(request, "Barang ini sedang tidak tersedia.")
        return redirect("item_detail", pk=pk)
    if request.method == "POST":
        errors, cleaned = services.validate_request_form(request.POST, item)
        if not errors:
            Transaction.objects.create(
                item=item,
                borrower=request.user,
                start_date=cleaned["start_date"],
                end_date=cleaned["end_date"],
                purpose=cleaned["purpose"],
                status="diajukan",
            )
            messages.success(request, "Pengajuan terkirim. Pemilik akan menanggapi dalam 2 hari.")
            return redirect("my_requests")
        ctx = services.request_form_context(pk, request.user, request.POST, errors)
    return render(request, "core/request_form.html", ctx)


@login_required
def my_requests_view(request):
    return render(request, "core/my_requests.html", services.my_requests_context(request.user, request.GET.get("status", "")))


# ------------------------------------------------------------------ pemilik
@login_required
def my_items_view(request):
    return render(request, "core/my_items.html", services.my_items_context(request.user))


def _save_item_from_post(user, post, files, item=None):
    category = Category.objects.filter(name=post.get("category", "").strip()).first()
    fields = {
        "category": category,
        "title": post.get("title", "").strip(),
        "description": post.get("description", "").strip(),
        "condition": post.get("condition", "").strip(),
        "pickup_location": post.get("pickup_location", "").strip(),
        "borrowing_rules_text": post.get("borrowing_rules", "").strip(),
    }
    if item is None:
        item = Item.objects.create(owner=user, **fields)
    else:
        for k, v in fields.items():
            setattr(item, k, v)
        item.save()

    has_primary = item.images.filter(is_primary=True).exists()
    for idx, photo in enumerate(f for f in files if getattr(f, "name", "")):
        ItemImage.objects.create(item=item, file=photo, is_primary=(not has_primary and idx == 0))
    return item


@login_required
def _item_form(request, pk=None):
    ctx = _need(services.item_form_context(request.user, pk))
    if request.method == "POST":
        files = request.FILES.getlist("photos")
        errors = services.validate_item_form(request.POST, files, is_create=pk is None)
        if not errors:
            _save_item_from_post(request.user, request.POST, files, ctx["item"])
            messages.success(request, "Barang berhasil diperbarui." if pk else "Barang berhasil ditambahkan.")
            return redirect("my_items")
        ctx = services.item_form_context(request.user, pk, request.POST, errors)
    return render(request, "core/item_form.html", ctx)


@login_required
def item_create_view(request):
    return _item_form(request)


@login_required
def item_edit_view(request, pk):
    return _item_form(request, pk)


@login_required
@require_POST
def item_toggle_view(request, pk):
    item = get_object_or_404(Item, pk=pk, owner=request.user)
    item.is_available = not item.is_available
    item.save(update_fields=["is_available"])
    messages.success(request, "Ketersediaan barang diperbarui.")
    return redirect("my_items")


@login_required
@require_POST
def item_delete_view(request, pk):
    item = get_object_or_404(Item, pk=pk, owner=request.user)
    if item.transactions.filter(status__in=Transaction.ACTIVE_STATUSES).exists():
        messages.error(request, "Barang yang sedang dalam proses peminjaman tidak dapat dihapus.")
        return redirect("my_items")
    item.delete()
    messages.success(request, "Barang dihapus.")
    return redirect("my_items")


@login_required
def incoming_view(request):
    return render(request, "core/incoming_requests.html", services.incoming_context(request.user))


# ------------------------------------------------------------------ transaksi bersama
@login_required
def transaction_detail_view(request, pk):
    return render(request, "core/transaction_detail.html", _need(services.transaction_context(pk, request.user)))


@login_required
@require_POST
def transaction_action_view(request, pk, action):
    spec = Transaction.TRANSITIONS.get(action)
    if not spec:
        raise Http404("Aksi tidak dikenal.")
    tx = get_object_or_404(Transaction.objects.select_related("item__owner", "borrower"), pk=pk)

    if tx.item.owner_id == request.user.id:
        role = "pemilik"
    elif tx.borrower_id == request.user.id:
        role = "peminjam"
    else:
        raise PermissionDenied

    allowed_from, target_status, allowed_roles = spec
    valid_sources = (allowed_from,) if isinstance(allowed_from, str) else allowed_from
    if role not in allowed_roles or tx.status not in valid_sources:
        messages.error(request, "Aksi ini tidak dapat dilakukan pada status saat ini.")
        return redirect("transaction_detail", pk=pk)

    if action == "setujui" and tx.has_schedule_conflict():
        messages.error(request, "Jadwal bentrok dengan peminjaman lain yang sudah disetujui.")
        return redirect("transaction_detail", pk=pk)

    tx.status = target_status
    tx.save(update_fields=["status", "updated_at"])
    if action == "serah_terima":
        tx.item.is_available = False
        tx.item.save(update_fields=["is_available"])
    elif action == "konfirmasi_kembali":
        tx.item.is_available = True
        tx.item.save(update_fields=["is_available"])

    messages.success(request, services.ACTION_MESSAGES[action])
    return redirect("transaction_detail", pk=pk)


@login_required
def history_view(request):
    return render(request, "core/history.html", services.history_context(request.user, request.GET.get("status", "")))


@login_required
def review_create_view(request, pk):
    ctx = _need(services.review_context(pk, request.user))
    if not ctx["can_review"]:  # BR-07
        messages.error(request, "Ulasan hanya dapat diberikan satu kali setelah transaksi selesai.")
        return redirect("transaction_detail", pk=pk)
    if request.method == "POST":
        errors = services.validate_review(request.POST)
        if not errors:
            tx = ctx["tx"]
            reviewee = tx.borrower if tx.is_mine_as_owner else tx.item.owner
            Review.objects.create(
                transaction=tx,
                reviewer=request.user,
                reviewee=reviewee,
                rating=int(request.POST["rating"]),
                comment=request.POST.get("comment", "").strip(),
            )
            messages.success(request, "Terima kasih, ulasan Anda tersimpan.")
            return redirect("history")
        ctx = services.review_context(pk, request.user, request.POST, errors)
    return render(request, "core/review_form.html", ctx)


# ------------------------------------------------------------------ admin
@login_required
def admin_dashboard_view(request):
    _need_admin(request.user)
    return render(request, "core/admin_dashboard.html", services.admin_dashboard_context())


@login_required
def admin_categories_view(request):
    _need_admin(request.user)
    form, errors = None, None
    if request.method == "POST":
        form = {k: request.POST.get(k, "").strip() for k in ("name", "description")}
        errors = {} if form["name"] else {"name": "Nama kategori wajib diisi."}
        if not errors and Category.objects.filter(name__iexact=form["name"]).exists():
            errors["name"] = "Nama kategori sudah ada."
        if not errors:
            Category.objects.create(name=form["name"], slug=slugify(form["name"]), description=form["description"])
            messages.success(request, "Kategori ditambahkan.")
            return redirect("admin_categories")
    return render(request, "core/admin_categories.html", services.admin_categories_context(form, errors))


@login_required
@require_POST
def category_update_view(request, pk):
    _need_admin(request.user)
    cat = get_object_or_404(Category, pk=pk)
    name = request.POST.get("name", "").strip()
    if not name:
        messages.error(request, "Nama kategori wajib diisi.")
        return redirect("admin_categories")
    cat.name = name
    cat.slug = slugify(name)
    cat.description = request.POST.get("description", "").strip()
    cat.save()
    messages.success(request, "Kategori diperbarui.")
    return redirect("admin_categories")


@login_required
@require_POST
def category_delete_view(request, pk):
    _need_admin(request.user)
    cat = get_object_or_404(Category, pk=pk)
    if cat.items.exists():
        messages.error(request, "Kategori tidak dapat dihapus karena masih digunakan oleh barang.")
        return redirect("admin_categories")
    cat.delete()
    messages.success(request, "Kategori dihapus.")
    return redirect("admin_categories")


@login_required
def admin_moderation_view(request):
    _need_admin(request.user)
    return render(request, "core/admin_moderation.html", services.admin_moderation_context(request.GET.get("tab", "akun")))


@login_required
@require_POST
def user_toggle_view(request, pk):
    _need_admin(request.user)
    target = get_object_or_404(User, pk=pk)
    target.is_active = not target.is_active
    target.save(update_fields=["is_active"])
    messages.success(request, "Status akun diperbarui.")
    return redirect(f"{reverse('admin_moderation')}?tab=akun")


@login_required
@require_POST
def moderate_item_view(request, pk):
    _need_admin(request.user)
    item = get_object_or_404(Item, pk=pk)
    item.is_available = not item.is_available
    item.save(update_fields=["is_available"])
    messages.success(request, "Status barang diperbarui.")
    return redirect(f"{reverse('admin_moderation')}?tab=barang")
