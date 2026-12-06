from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import include, path

urlpatterns = [
    path("django-admin/", admin.site.urls),  # admin bawaan Django (cadangan)
    path("", include("core.urls")),
]
# Foto unggahan dilayani Django hanya saat pengembangan (DEBUG). Di produksi pakai web server.
if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
