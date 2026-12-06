"""Fungsi bantu murni Python (tanpa Django)."""
import datetime as dt

MONTHS = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"]


def fmt_date(d):
    """date -> '5 Des 2026'."""
    return f"{d.day} {MONTHS[d.month - 1]} {d.year}"


def fmt_period(a, b):
    """Dua tanggal -> '12–14 Des 2026' atau '30 Nov 2026 – 3 Des 2026'."""
    if a.year == b.year and a.month == b.month:
        return f"{a.day}–{b.day} {MONTHS[a.month - 1]} {a.year}"
    return f"{fmt_date(a)} – {fmt_date(b)}"


def parse_iso_date(value):
    """'2026-12-05' -> date, atau None bila tidak valid."""
    try:
        return dt.date.fromisoformat(value)
    except (TypeError, ValueError):
        return None


def fmt_datetime(d):
    """datetime -> '5 Des 2026, 14.30'."""
    return f"{fmt_date(d)}, {d.hour:02d}.{d.minute:02d}"
