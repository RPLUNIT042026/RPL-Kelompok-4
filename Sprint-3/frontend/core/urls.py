from django.urls import path

from core import views

urlpatterns = [
    # Akun
    path("masuk/", views.login_view, name="login"),
    path("daftar/", views.register_view, name="register"),
    path("keluar/", views.logout_view, name="logout"),
    path("profil/", views.profile_view, name="profile"),
    # Katalog dan peminjaman (peminjam)
    path("", views.catalog_view, name="catalog"),
    path("barang/<int:pk>/", views.item_detail_view, name="item_detail"),
    path("barang/<int:pk>/ajukan/", views.request_create_view, name="request_create"),
    path("peminjaman/", views.my_requests_view, name="my_requests"),
    # Pemilik
    path("barang-saya/", views.my_items_view, name="my_items"),
    path("barang-saya/tambah/", views.item_create_view, name="item_create"),
    path("barang-saya/<int:pk>/ubah/", views.item_edit_view, name="item_edit"),
    path("barang-saya/<int:pk>/ketersediaan/", views.item_toggle_view, name="item_toggle"),
    path("barang-saya/<int:pk>/hapus/", views.item_delete_view, name="item_delete"),
    path("permintaan-masuk/", views.incoming_view, name="incoming_requests"),
    # Transaksi bersama
    path("transaksi/<int:pk>/", views.transaction_detail_view, name="transaction_detail"),
    path("transaksi/<int:pk>/aksi/<str:action>/", views.transaction_action_view, name="transaction_action"),
    path("transaksi/<int:pk>/ulasan/", views.review_create_view, name="review_create"),
    path("riwayat/", views.history_view, name="history"),
    # Notifikasi
    path("notifikasi/", views.notifications_view, name="notifications"),
    path("notifikasi/tandai-semua/", views.notification_read_all_view, name="notification_read_all"),
    path("notifikasi/<int:pk>/buka/", views.notification_open_view, name="notification_open"),
    # Admin
    path("admin-panel/", views.admin_dashboard_view, name="admin_dashboard"),
    path("admin-panel/kategori/", views.admin_categories_view, name="admin_categories"),
    path("admin-panel/kategori/<int:pk>/ubah/", views.category_update_view, name="category_update"),
    path("admin-panel/kategori/<int:pk>/hapus/", views.category_delete_view, name="category_delete"),
    path("admin-panel/moderasi/", views.admin_moderation_view, name="admin_moderation"),
    path("admin-panel/pengguna/<int:pk>/status/", views.user_toggle_view, name="user_toggle"),
    path("admin-panel/barang/<int:pk>/status/", views.moderate_item_view, name="moderate_item"),
]
