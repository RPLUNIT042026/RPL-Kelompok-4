"""Konteks yang tersedia di semua template."""
from core.models import Notification


def base(request):
    user = request.user
    unread = Notification.objects.filter(recipient=user, is_read=False).count() if user.is_authenticated else 0
    return {"current_user": user, "demo_mode": False, "unread_count": unread}
