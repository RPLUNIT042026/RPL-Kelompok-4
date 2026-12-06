"""Pengaturan Django untuk BorrowMate (Sprint 3: frontend + backend dengan SQLite)."""
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent

# PENTING untuk produksi: ganti SECRET_KEY, setel DEBUG = False, dan isi ALLOWED_HOSTS.
SECRET_KEY = "ganti-ini-di-produksi-jangan-dipakai-apa-adanya"
DEBUG = True
ALLOWED_HOSTS = []

INSTALLED_APPS = [
    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",
    "core",
]

MIDDLEWARE = [
    "django.middleware.security.SecurityMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
]

ROOT_URLCONF = "borrowmate.urls"

TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [],
        "APP_DIRS": True,
        "OPTIONS": {
            "context_processors": [
                "django.template.context_processors.request",
                "django.contrib.auth.context_processors.auth",
                "django.contrib.messages.context_processors.messages",
                "core.context_processors.base",
            ],
        },
    },
]

WSGI_APPLICATION = "borrowmate.wsgi.application"

# Database: SQLite (berkas db.sqlite3 dibuat otomatis saat `migrate`).
DATABASES = {
    "default": {
        "ENGINE": "django.db.backends.sqlite3",
        "NAME": BASE_DIR / "db.sqlite3",
    }
}

# Pengguna kustom (NIM, nama lengkap, dst.) dan login dengan NIM atau email.
AUTH_USER_MODEL = "core.User"
AUTHENTICATION_BACKENDS = ["core.auth_backends.NimOrEmailBackend"]
LOGIN_URL = "login"
LOGIN_REDIRECT_URL = "catalog"
LOGOUT_REDIRECT_URL = "login"

AUTH_PASSWORD_VALIDATORS = [
    {"NAME": "django.contrib.auth.password_validation.MinimumLengthValidator", "OPTIONS": {"min_length": 8}},
    {"NAME": "django.contrib.auth.password_validation.CommonPasswordValidator"},
    {"NAME": "django.contrib.auth.password_validation.NumericPasswordValidator"},
]

LANGUAGE_CODE = "id"
TIME_ZONE = "Asia/Jakarta"
USE_I18N = True
USE_TZ = True

STATIC_URL = "static/"
MEDIA_URL = "media/"
MEDIA_ROOT = BASE_DIR / "media"  # foto barang tersimpan di sini
DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"

# Notifikasi email. Saat pengembangan, email dicetak di terminal (bukan dikirim sungguhan).
# Untuk email sungguhan, ganti EMAIL_BACKEND ke "django.core.mail.backends.smtp.EmailBackend"
# dan isi EMAIL_HOST, EMAIL_PORT, EMAIL_HOST_USER, EMAIL_HOST_PASSWORD, EMAIL_USE_TLS.
NOTIFY_BY_EMAIL = True
EMAIL_BACKEND = "django.core.mail.backends.console.EmailBackend"
DEFAULT_FROM_EMAIL = "BorrowMate <no-reply@borrowmate.local>"
SITE_URL = "http://127.0.0.1:8000"  # dipakai untuk tautan di email
