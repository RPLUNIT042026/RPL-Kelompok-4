"""Konteks yang tersedia di semua template."""
from django.conf import settings


def base(request):
    return {
        "current_user": request.user if request.user.is_authenticated else None,
        "demo_mode": getattr(settings, "DEMO_MODE", False),
    }
