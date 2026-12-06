"""State machine transaksi peminjaman (murni Python, tanpa Django).

Mengikuti rencana-mockup bagian 7 dan state machine diagram Sprint 2:

    Diajukan -> Disetujui -> Dipinjam -> Menunggu konfirmasi pengembalian -> Selesai
        |           |
        +-> Ditolak  +-> Dibatalkan        (Diajukan juga dapat Dibatalkan oleh peminjam)

Dipakai oleh model, service, view, dan test. Mengubah aturan cukup di sini.
"""

STATUS_CHOICES = [
    ("diajukan", "Diajukan"),
    ("disetujui", "Disetujui"),
    ("dipinjam", "Dipinjam"),
    ("menunggu_konfirmasi", "Menunggu konfirmasi pengembalian"),
    ("selesai", "Selesai"),
    ("ditolak", "Ditolak"),
    ("dibatalkan", "Dibatalkan"),
]
STATUS_LABELS = dict(STATUS_CHOICES)

# Status yang memblokir jadwal (BR-05, NFR-07)
BLOCKING = ("disetujui", "dipinjam", "menunggu_konfirmasi")
# Status yang berarti barang sedang berada di tangan peminjam
ON_LOAN = ("dipinjam", "menunggu_konfirmasi")
# Status akhir (tidak ada aksi lagi)
FINAL = ("selesai", "ditolak", "dibatalkan")
# Status yang belum berakhir
OPEN = ("diajukan",) + BLOCKING

PEMILIK, PEMINJAM = "pemilik", "peminjam"

# (aksi, status_asal, peran_yang_boleh, status_tujuan)
RULES = [
    ("setujui", "diajukan", {PEMILIK}, "disetujui"),
    ("tolak", "diajukan", {PEMILIK}, "ditolak"),
    ("batalkan", "diajukan", {PEMINJAM}, "dibatalkan"),
    ("batalkan", "disetujui", {PEMILIK, PEMINJAM}, "dibatalkan"),
    ("serah_terima", "disetujui", {PEMILIK, PEMINJAM}, "dipinjam"),
    ("tandai_kembali", "dipinjam", {PEMINJAM}, "menunggu_konfirmasi"),
    ("konfirmasi_kembali", "menunggu_konfirmasi", {PEMILIK}, "selesai"),
]
ACTIONS = {r[0] for r in RULES}

ACTION_MESSAGES = {
    "setujui": "Permintaan disetujui. Peminjam akan diberi tahu.",
    "tolak": "Permintaan ditolak. Peminjam akan diberi tahu.",
    "batalkan": "Pengajuan dibatalkan.",
    "serah_terima": "Serah-terima dikonfirmasi. Status menjadi Dipinjam.",
    "tandai_kembali": "Barang ditandai dikembalikan. Menunggu konfirmasi pemilik.",
    "konfirmasi_kembali": "Pengembalian dikonfirmasi. Transaksi selesai dan barang kembali tersedia.",
}

# Label aksi untuk tombol: (kunci, label, gaya)
_BUTTONS = {
    "setujui": ("Setujui", "primary"),
    "tolak": ("Tolak", "warn"),
    "serah_terima": ("Konfirmasi serah-terima", "primary"),
    "tandai_kembali": ("Tandai dikembalikan", "primary"),
    "konfirmasi_kembali": ("Konfirmasi penerimaan", "primary"),
}


def next_status(action, status, role):
    """Status tujuan bila `role` menjalankan `action` pada `status`; None bila tidak diizinkan."""
    for act, src, roles, dst in RULES:
        if act == action and src == status and role in roles:
            return dst
    return None


def allowed_actions(status, role):
    """Daftar kunci aksi yang boleh dijalankan `role` pada `status`."""
    return [act for act, src, roles, _ in RULES if src == status and role in roles]


def actions_for(status, role):
    """Aksi tampilan (tombol) dan keterangan untuk halaman detail transaksi.

    Mengembalikan (daftar_aksi, keterangan). `kind` = "post" (tombol form) atau "link" (ke halaman lain).
    """
    def a(key, label, style="primary", kind="post"):
        return {"key": key, "label": label, "style": style, "kind": kind}

    if role not in (PEMILIK, PEMINJAM):
        return [], "Anda melihat transaksi ini sebagai pengamat."
    buttons = []
    for act in allowed_actions(status, role):
        label, style = _BUTTONS.get(act, ("Batalkan pengajuan" if status == "diajukan" else "Batalkan", "warn"))
        buttons.append(a(act, label, style))
    buttons.sort(key=lambda b: b["style"] == "warn")  # aksi utama dulu, aksi pembatalan terakhir
    if status == "dipinjam" and role == PEMILIK:
        return [], "Pantau jadwal pengembalian. Penanda Terlambat muncul otomatis bila lewat jadwal."
    if status == "menunggu_konfirmasi" and role == PEMINJAM:
        return [], "Menunggu konfirmasi pemilik."
    if status == "selesai":
        return [a("ulasan", "Beri ulasan", "primary", "link")], ""
    if status in ("ditolak", "dibatalkan"):
        return [], "Tidak ada aksi untuk status ini."
    return buttons, ""


# ---------------------------------------------------------------- garis waktu
FLOW = [
    ("diajukan", "Pengajuan dikirim"),
    ("disetujui", "Disetujui pemilik"),
    ("dipinjam", "Serah-terima dikonfirmasi"),
    ("menunggu_konfirmasi", "Peminjam menandai dikembalikan"),
    ("selesai", "Pemilik mengonfirmasi penerimaan"),
]
END_LABELS = {"ditolak": "Ditolak oleh pemilik", "dibatalkan": "Dibatalkan"}
_FLOW_KEYS = [k for k, _ in FLOW]


def build_timeline(status, events):
    """Susun garis waktu untuk tampilan.

    `events` = daftar (status, teks_tanggal) berurutan yang sudah tercatat.
    Langkah yang belum terjadi pada alur normal ditampilkan sebagai belum selesai.
    """
    done = {s: d for s, d in events}
    rows = []
    if status in END_LABELS:
        for s, label in FLOW[:1]:
            rows.append({"label": label, "date": done.get(s, "-"), "done": True})
        rows.append({"label": END_LABELS[status], "date": done.get(status, "-"), "done": True})
        return rows
    reached = _FLOW_KEYS.index(status) if status in _FLOW_KEYS else -1
    for i, (s, label) in enumerate(FLOW):
        is_done = i <= reached
        rows.append({"label": label, "date": done.get(s, "-") if is_done else "Belum terjadi", "done": is_done})
    return rows
