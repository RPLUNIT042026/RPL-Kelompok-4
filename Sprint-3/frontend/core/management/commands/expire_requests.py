"""Batalkan pengajuan yang tidak diproses pemilik dalam 2 hari (BR-06).

Jalankan manual:   python manage.py expire_requests
Atau jadwalkan (cron / Task Scheduler) tiap jam.
"""
from django.core.management.base import BaseCommand

from core import services


class Command(BaseCommand):
    help = "Membatalkan otomatis pengajuan berstatus Diajukan yang sudah lebih dari 2 hari."

    def handle(self, *args, **options):
        n = services.expire_stale_requests(days=2)
        self.stdout.write(self.style.SUCCESS(f"{n} pengajuan kedaluwarsa dibatalkan."))
