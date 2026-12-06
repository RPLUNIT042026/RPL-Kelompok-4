"""Login dengan NIM atau email (UC-02)."""
from django.contrib.auth import get_user_model
from django.contrib.auth.backends import ModelBackend
from django.db.models import Q


class NimOrEmailBackend(ModelBackend):
    def authenticate(self, request, username=None, password=None, **kwargs):
        if not username or password is None:
            return None
        User = get_user_model()
        ident = username.strip()
        users = User.objects.filter(Q(username__iexact=ident) | Q(email__iexact=ident) | Q(nim__iexact=ident))
        if users.count() != 1:
            User().set_password(password)  # samakan waktu respons agar tidak membocorkan keberadaan akun
            return None
        user = users.first()
        if user.check_password(password) and self.user_can_authenticate(user):
            return user
        return None
