"""Notifikasi: pesan di aplikasi (lonceng) dan email.

Dipanggil oleh `core.services` setiap kali status transaksi berubah (UC-06, UC-11, UC-12, UC-13,
UC-17). Email dikirim setelah transaksi database berhasil (on_commit) dan hanya bila
`NOTIFY_BY_EMAIL = True`. Saat pengembangan email dicetak ke terminal (EMAIL_BACKEND console).
"""
from django.conf import settings
from django.core.mail import send_mail
from django.db import transaction as db_transaction
from django.urls import reverse

from core.models import Notification


def _url(tx):
    return reverse("transaction_detail", args=[tx.pk])


def _other_party(tx, actor):
    owner = tx.item.owner
    return tx.borrower if actor.pk == owner.pk else owner


def _send_email(to, message, url):
    link = f"{settings.SITE_URL.rstrip('/')}{url}" if url else settings.SITE_URL
    body = f"{message}\n\nBuka BorrowMate: {link}\n\nEmail ini dikirim otomatis, mohon tidak dibalas."
    send_mail("Notifikasi BorrowMate", body, settings.DEFAULT_FROM_EMAIL, [to], fail_silently=True)


def notify(recipient, message, url=""):
    """Simpan notifikasi untuk `recipient` dan jadwalkan email bila diaktifkan."""
    n = Notification.objects.create(recipient=recipient, message=message[:255], url=url)
    if getattr(settings, "NOTIFY_BY_EMAIL", False) and recipient.email:
        email = recipient.email
        db_transaction.on_commit(lambda: _send_email(email, message, url))
    return n


def notify_new_request(tx):
    """UC-06: pemilik diberi tahu ada pengajuan baru."""
    return notify(tx.item.owner,
                  f"{tx.borrower.display_name} mengajukan peminjaman {tx.item.title} ({tx.period}).", _url(tx))


def notify_action(tx, action, actor):
    """Beri tahu pihak yang perlu tahu setelah `actor` menjalankan `action`."""
    item, name, url = tx.item.title, actor.display_name, _url(tx)
    if action == "setujui":
        return notify(tx.borrower, f"Permintaan Anda untuk {item} disetujui oleh {name}.", url)
    if action == "tolak":
        return notify(tx.borrower, f"Permintaan Anda untuk {item} ditolak oleh {name}.", url)
    if action == "batalkan":
        return notify(_other_party(tx, actor), f"{name} membatalkan peminjaman {item} ({tx.period}).", url)
    if action == "serah_terima":
        return notify(_other_party(tx, actor), f"{name} mengonfirmasi serah-terima {item}. Status menjadi Dipinjam.", url)
    if action == "tandai_kembali":
        return notify(tx.item.owner, f"{name} menandai {item} sudah dikembalikan. Mohon konfirmasi penerimaan.", url)
    if action == "konfirmasi_kembali":
        return notify(tx.borrower, f"Pengembalian {item} dikonfirmasi. Transaksi selesai, Anda dapat memberi ulasan.", url)
    return None


def notify_expired(tx):
    """BR-06: pengajuan kedaluwarsa, kedua pihak diberi tahu."""
    url = _url(tx)
    notify(tx.borrower, f"Pengajuan {tx.item.title} dibatalkan otomatis karena tidak diproses pemilik dalam 2 hari.", url)
    notify(tx.item.owner, f"Permintaan {tx.borrower.display_name} untuk {tx.item.title} kedaluwarsa karena tidak diproses.", url)


def notify_review(review):
    """UC-09: penerima ulasan diberi tahu."""
    return notify(review.reviewee,
                  f"{review.reviewer.display_name} memberi Anda ulasan {review.rating} dari 5 untuk {review.transaction.item.title}.",
                  reverse("profile"))
