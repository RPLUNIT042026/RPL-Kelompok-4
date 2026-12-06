"""Views BorrowMate.

Setiap view tipis: ambil konteks dari `core.services`, validasi, simpan, lalu render/redirect.
Aturan akses di sini adalah pengamanan sebenarnya (bukan hanya menyembunyikan tombol).
"""
from functools import wraps

from django.contrib import messages
from django.contrib.auth import authenticate, login, logout
from django.contrib.auth.decorators import login_required
from django.core.exceptions import PermissionDenied
from django.http import Http404
from django.shortcuts import get_object_or_404, redirect, render
from django.urls import reverse
from django.utils.http import url_has_allowed_host_and_scheme
from django.views.decorators.http import require_POST

from core import services
from core.models import Category, Item, Notification, User


def admin_required(view):
    """Hanya admin (is_staff atau role admin). Pengguna biasa mendapat 403."""
    @wraps(view)
    @login_required
    def wrapper(request, *args, **kwargs):
        if not request.user.is_admin:
            raise PermissionDenied
        return view(request, *args, **kwargs)
    return wrapper


def _need(ctx):
    if ctx is None:
        raise Http404("Data tidak ditemukan.")
    return ctx


# ------------------------------------------------------------------ akun
def login_view(request):
    if request.user.is_authenticated:
        return redirect("catalog")
    form, errors = {}, {}
    if request.method == "POST":
        identifier = request.POST.get("identifier", "").strip()
        form = {"identifier": identifier}
        errors = services.validate_login(request.POST)
        if not errors:
            user = authenticate(request, username=identifier, password=request.POST.get("password", ""))
            if user is None:
                if services.find_inactive_user(identifier, request.POST.get("password", "")):
                    errors["form"] = "Akun Anda dinonaktifkan admin. Hubungi admin untuk mengaktifkannya."  # UC-02 3b
                else:
                    errors["form"] = "NIM/email atau kata sandi tidak sesuai."  # UC-02 3a
            else:
                login(request, user)
                messages.success(request, "Selamat datang kembali di BorrowMate.")
                nxt = request.POST.get("next") or request.GET.get("next") or ""
                if nxt and url_has_allowed_host_and_scheme(nxt, allowed_hosts={request.get_host()}, require_https=request.is_secure()):
                    return redirect(nxt)
                return redirect("catalog")
    return render(request, "core/login.html", {"form": form, "errors": errors})


def register_view(request):
    if request.user.is_authenticated:
        return redirect("catalog")
    form, errors = {}, {}
    if request.method == "POST":
        form = {k: request.POST.get(k, "") for k in ("full_name", "nim", "email")}
        errors = services.validate_register(request.POST)
        if not errors:
            services.create_user(request.POST)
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
        form = {**services.profile_form(request.user),
                **{k: request.POST.get(k, "") for k in ("full_name", "email", "phone_number")}}
        errors = services.validate_profile(request.POST, request.user)
        if not errors:
            services.update_profile(request.user, request.POST)
            messages.success(request, "Profil berhasil diperbarui.")
            return redirect("profile")
    return render(request, "core/profile.html", services.profile_context(request.user, form, errors))


# ------------------------------------------------------------------ katalog dan peminjaman
@login_required
def catalog_view(request):
    ctx = services.catalog_context(request.user, request.GET.get("q", "").strip(),
                                   request.GET.get("kategori", ""), request.GET.get("tersedia") == "1")
    return render(request, "core/catalog.html", ctx)


@login_required
def item_detail_view(request, pk):
    return render(request, "core/item_detail.html", _need(services.item_detail_context(request.user, pk)))


@login_required
def request_create_view(request, pk):
    ctx = _need(services.request_form_context(request.user, pk))
    item = ctx["item"]
    blocker = services.request_blocker(request.user, item)
    if blocker:
        messages.error(request, blocker)
        return redirect("item_detail", pk=pk)
    if request.method == "POST":
        errors, cleaned = services.validate_request_form(request.POST, item)
        if not errors:
            if services.create_request(request.user, item, cleaned) is None:
                errors["conflict"] = "Jadwal baru saja terisi peminjaman lain. Pilih tanggal lain."
            else:
                messages.success(request, "Pengajuan terkirim. Pemilik akan menanggapi dalam 2 hari.")
                return redirect("my_requests")
        ctx = services.request_form_context(request.user, pk, request.POST, errors)
    return render(request, "core/request_form.html", ctx)


@login_required
def my_requests_view(request):
    return render(request, "core/my_requests.html", services.my_requests_context(request.user, request.GET.get("status", "")))


# ------------------------------------------------------------------ pemilik
@login_required
def my_items_view(request):
    return render(request, "core/my_items.html", services.my_items_context(request.user))


def _item_form(request, pk=None):
    ctx = _need(services.item_form_context(request.user, pk))
    item = ctx["item"]
    if request.method == "POST":
        files = request.FILES.getlist("photos")
        delete_ids = [int(x) for x in request.POST.getlist("delete_photo") if x.isdigit()]
        errors = services.validate_item_form(request.POST, files, existing_count=len(ctx["photos"]), delete_ids=delete_ids)
        if not errors:
            services.save_item(request.user, request.POST, files, item=item, delete_ids=delete_ids)
            messages.success(request, "Barang berhasil diperbarui." if item else "Barang berhasil ditambahkan.")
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
    item.save(update_fields=["is_available", "updated_at"])
    messages.success(request, "Barang ditampilkan di katalog." if item.is_available else "Barang disembunyikan dari katalog.")
    return redirect("my_items")


@login_required
@require_POST
def item_delete_view(request, pk):
    item = get_object_or_404(Item, pk=pk, owner=request.user)
    if item.transactions.exists():
        messages.error(request, "Barang yang punya transaksi tidak dapat dihapus. Sembunyikan saja dari katalog.")
    else:
        item.delete()  # foto ikut terhapus (komposisi Item -> ItemImage)
        messages.success(request, "Barang dihapus.")
    return redirect("my_items")


@login_required
def incoming_view(request):
    return render(request, "core/incoming_requests.html", services.incoming_context(request.user))


# ------------------------------------------------------------------ transaksi bersama
@login_required
def transaction_detail_view(request, pk):
    return render(request, "core/transaction_detail.html", _need(services.transaction_context(request.user, pk)))


@login_required
@require_POST
def transaction_action_view(request, pk, action):
    ok, message = services.apply_action(request.user, pk, action, request.POST.get("alasan", "").strip())
    (messages.success if ok else messages.error)(request, message)
    return redirect("transaction_detail", pk=pk)


@login_required
def history_view(request):
    return render(request, "core/history.html", services.history_context(request.user, request.GET.get("status", "")))


@login_required
def review_create_view(request, pk):
    ctx = _need(services.review_context(request.user, pk))
    if not ctx["can_review"]:
        if ctx["already_reviewed"]:
            messages.error(request, "Anda sudah memberi ulasan untuk transaksi ini.")
        else:
            messages.error(request, "Ulasan hanya dapat diberikan setelah transaksi selesai.")  # BR-07
        return redirect("transaction_detail", pk=pk)
    if request.method == "POST":
        errors = services.validate_review(request.POST)
        if not errors:
            services.create_review(request.user, ctx["tx"], request.POST)
            messages.success(request, "Terima kasih, ulasan Anda tersimpan.")
            return redirect("history")
        ctx = services.review_context(request.user, pk, request.POST, errors)
    return render(request, "core/review_form.html", ctx)


# ------------------------------------------------------------------ admin
@admin_required
def admin_dashboard_view(request):
    return render(request, "core/admin_dashboard.html", services.admin_dashboard_context())


@admin_required
def admin_categories_view(request):
    form, errors = None, None
    if request.method == "POST":
        form = {k: request.POST.get(k, "") for k in ("name", "description")}
        errors = services.validate_category(form["name"])
        if not errors:
            Category.objects.create(name=form["name"].strip(), description=form["description"].strip())
            messages.success(request, "Kategori ditambahkan.")
            return redirect("admin_categories")
    return render(request, "core/admin_categories.html", services.admin_categories_context(form, errors))


@admin_required
@require_POST
def category_update_view(request, pk):
    cat = get_object_or_404(Category, pk=pk)
    errors = services.validate_category(request.POST.get("name"), exclude_pk=pk)
    if errors:
        messages.error(request, errors["name"])
    else:
        cat.name = request.POST["name"].strip()
        cat.save()
        messages.success(request, "Kategori diperbarui.")
    return redirect("admin_categories")


@admin_required
@require_POST
def category_delete_view(request, pk):
    cat = get_object_or_404(Category, pk=pk)
    if cat.items.exists():
        messages.error(request, "Kategori yang masih dipakai barang tidak dapat dihapus.")
    else:
        cat.delete()
        messages.success(request, "Kategori dihapus.")
    return redirect("admin_categories")


@admin_required
def admin_moderation_view(request):
    return render(request, "core/admin_moderation.html", services.admin_moderation_context(request.GET.get("tab", "akun")))


@admin_required
@require_POST
def user_toggle_view(request, pk):
    user = get_object_or_404(User, pk=pk)
    if user.pk == request.user.pk or user.is_staff:
        messages.error(request, "Akun admin tidak dapat dinonaktifkan dari halaman ini.")
    else:
        user.is_active = not user.is_active
        user.save(update_fields=["is_active"])
        messages.success(request, "Akun diaktifkan." if user.is_active else "Akun dinonaktifkan. Pengguna tidak dapat masuk.")
    return redirect(f"{reverse('admin_moderation')}?tab=akun")


@admin_required
@require_POST
def moderate_item_view(request, pk):
    item = get_object_or_404(Item, pk=pk)
    item.is_active = not item.is_active
    item.save(update_fields=["is_active", "updated_at"])
    messages.success(request, "Barang diaktifkan kembali." if item.is_active else "Barang dinonaktifkan dan tidak tampil di katalog.")
    return redirect(f"{reverse('admin_moderation')}?tab=barang")


# ------------------------------------------------------------------ notifikasi
@login_required
def notifications_view(request):
    return render(request, "core/notifications.html", services.notifications_context(request.user))


@login_required
def notification_open_view(request, pk):
    """Tandai dibaca lalu buka tautannya. Hanya notifikasi milik sendiri (selain itu 404)."""
    n = get_object_or_404(Notification, pk=pk, recipient=request.user)
    if not n.is_read:
        n.is_read = True
        n.save(update_fields=["is_read"])
    if n.url and url_has_allowed_host_and_scheme(n.url, allowed_hosts={request.get_host()}):
        return redirect(n.url)
    return redirect("notifications")


@login_required
@require_POST
def notification_read_all_view(request):
    services.mark_all_read(request.user)
    messages.success(request, "Semua notifikasi ditandai sudah dibaca.")
    return redirect("notifications")
