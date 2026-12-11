import type { PartyRole, TransactionAction, TransactionStatus } from "./types";

export const BLOCKING_STATUSES: TransactionStatus[] = [
  "disetujui",
  "dipinjam",
  "menunggu_konfirmasi",
];

export const ON_LOAN_STATUSES: TransactionStatus[] = ["dipinjam", "menunggu_konfirmasi"];

export const FINAL_STATUSES: TransactionStatus[] = ["selesai", "ditolak", "dibatalkan"];

interface Rule {
  action: TransactionAction;
  from: TransactionStatus;
  roles: PartyRole[];
  to: TransactionStatus;
}

export const WORKFLOW_RULES: Rule[] = [
  { action: "setujui", from: "diajukan", roles: ["pemilik"], to: "disetujui" },
  { action: "tolak", from: "diajukan", roles: ["pemilik"], to: "ditolak" },
  { action: "batalkan", from: "diajukan", roles: ["peminjam"], to: "dibatalkan" },
  { action: "batalkan", from: "disetujui", roles: ["pemilik", "peminjam"], to: "dibatalkan" },
  { action: "serah_terima", from: "disetujui", roles: ["pemilik", "peminjam"], to: "dipinjam" },
  { action: "tandai_kembali", from: "dipinjam", roles: ["peminjam"], to: "menunggu_konfirmasi" },
  { action: "konfirmasi_kembali", from: "menunggu_konfirmasi", roles: ["pemilik"], to: "selesai" },
];

export const ACTION_MESSAGES: Record<TransactionAction, string> = {
  setujui: "Permintaan disetujui. Peminjam akan diberi tahu.",
  tolak: "Permintaan ditolak. Peminjam akan diberi tahu.",
  batalkan: "Pengajuan dibatalkan.",
  serah_terima: "Serah-terima dikonfirmasi. Status menjadi Dipinjam.",
  tandai_kembali: "Barang ditandai dikembalikan. Menunggu konfirmasi pemilik.",
  konfirmasi_kembali: "Pengembalian dikonfirmasi. Transaksi selesai dan barang kembali tersedia.",
};

const ACTION_BUTTONS: Partial<
  Record<TransactionAction, { label: string; style: "primary" | "warn" }>
> = {
  setujui: { label: "Setujui", style: "primary" },
  tolak: { label: "Tolak", style: "warn" },
  serah_terima: { label: "Konfirmasi serah-terima", style: "primary" },
  tandai_kembali: { label: "Tandai dikembalikan", style: "primary" },
  konfirmasi_kembali: { label: "Konfirmasi penerimaan", style: "primary" },
};

export function nextStatus(
  action: TransactionAction,
  status: TransactionStatus,
  role: PartyRole
): TransactionStatus | null {
  const found = WORKFLOW_RULES.find(
    (r) => r.action === action && r.from === status && r.roles.includes(role)
  );
  return found ? found.to : null;
}

export function allowedActions(status: TransactionStatus, role: PartyRole): TransactionAction[] {
  return WORKFLOW_RULES.filter((r) => r.from === status && r.roles.includes(role)).map(
    (r) => r.action
  );
}

export interface ActionButton {
  key: TransactionAction | "ulasan";
  label: string;
  style: "primary" | "warn";
  kind: "post" | "link";
}

export function actionsFor(
  status: TransactionStatus,
  role: PartyRole
): { actions: ActionButton[]; note: string } {
  if (role !== "pemilik" && role !== "peminjam") {
    return { actions: [], note: "Anda melihat transaksi ini sebagai pengamat." };
  }
  if (status === "dipinjam" && role === "pemilik") {
    return {
      actions: [],
      note: "Pantau jadwal pengembalian. Penanda Terlambat muncul otomatis bila lewat jadwal.",
    };
  }
  if (status === "menunggu_konfirmasi" && role === "peminjam") {
    return { actions: [], note: "Menunggu konfirmasi pemilik." };
  }
  if (status === "selesai") {
    return {
      actions: [{ key: "ulasan", label: "Beri ulasan", style: "primary", kind: "link" }],
      note: "",
    };
  }
  if (status === "ditolak" || status === "dibatalkan") {
    return { actions: [], note: "Tidak ada aksi untuk status ini." };
  }

  const buttons: ActionButton[] = allowedActions(status, role).map((act) => {
    const cfg = ACTION_BUTTONS[act] ?? {
      label: status === "diajukan" ? "Batalkan pengajuan" : "Batalkan",
      style: "warn" as const,
    };
    return { key: act, label: cfg.label, style: cfg.style, kind: "post" };
  });

  buttons.sort((a, b) => Number(a.style === "warn") - Number(b.style === "warn"));
  return { actions: buttons, note: "" };
}

const FLOW: Array<{ status: TransactionStatus; label: string }> = [
  { status: "diajukan", label: "Pengajuan dikirim" },
  { status: "disetujui", label: "Disetujui pemilik" },
  { status: "dipinjam", label: "Serah-terima dikonfirmasi" },
  { status: "menunggu_konfirmasi", label: "Peminjam menandai dikembalikan" },
  { status: "selesai", label: "Pemilik mengonfirmasi penerimaan" },
];

const END_LABELS: Partial<Record<TransactionStatus, string>> = {
  ditolak: "Ditolak oleh pemilik",
  dibatalkan: "Dibatalkan",
};

export function buildTimeline(
  status: TransactionStatus,
  events: Array<{ status: TransactionStatus; dateText: string }>
) {
  const done = new Map<TransactionStatus, string>();
  for (const ev of events) {
    done.set(ev.status, ev.dateText);
  }

  const endLabel = END_LABELS[status];
  if (endLabel) {
    return [
      { label: FLOW[0].label, date: done.get("diajukan") ?? "-", done: true },
      { label: endLabel, date: done.get(status) ?? "-", done: true },
    ];
  }

  const reached = FLOW.findIndex((f) => f.status === status);
  return FLOW.map((step, i) => {
    const isDone = i <= reached;
    return {
      label: step.label,
      date: isDone ? done.get(step.status) ?? "-" : "Belum terjadi",
      done: isDone,
    };
  });
}
