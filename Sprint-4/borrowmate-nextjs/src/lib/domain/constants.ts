import type { ItemCondition, TransactionStatus } from "./types";

export const MAX_LOAN_DAYS = 7;
export const MAX_PHOTO_BYTES = 2 * 1024 * 1024;
export const ALLOWED_PHOTO_TYPES = ["image/jpeg", "image/png"] as const;

export const CONDITION_CHOICES: ItemCondition[] = ["Baru", "Sangat baik", "Baik", "Cukup"];

export const STATUS_LABELS: Record<TransactionStatus, string> = {
  diajukan: "Diajukan",
  disetujui: "Disetujui",
  dipinjam: "Dipinjam",
  menunggu_konfirmasi: "Menunggu konfirmasi pengembalian",
  selesai: "Selesai",
  ditolak: "Ditolak",
  dibatalkan: "Dibatalkan",
};

export const STATUS_BADGES: Record<
  TransactionStatus,
  { label: string; icon: string; css: string }
> = {
  diajukan: {
    label: "Diajukan",
    icon: "clock",
    css: "bg-status-diajukan border-dashed border-pine",
  },
  disetujui: {
    label: "Disetujui",
    icon: "check-circle",
    css: "bg-status-disetujui border-solid border-pine",
  },
  dipinjam: {
    label: "Dipinjam",
    icon: "package",
    css: "bg-status-dipinjam border-solid border-pine font-bold",
  },
  menunggu_konfirmasi: {
    label: "Menunggu konfirmasi pengembalian",
    icon: "hourglass",
    css: "bg-status-menunggu border-dotted border-pine",
  },
  selesai: {
    label: "Selesai",
    icon: "check-check",
    css: "bg-status-selesai border-double border-4 border-pine",
  },
  ditolak: {
    label: "Ditolak",
    icon: "x-circle",
    css: "bg-status-tutup border-solid border-pine border-[3px]",
  },
  dibatalkan: {
    label: "Dibatalkan",
    icon: "ban",
    css: "bg-status-tutup border-dashed border-pine",
  },
};

export const STATUS_FILTERS: Array<{ value: string; label: string }> = [
  { value: "", label: "Semua" },
  { value: "diajukan", label: "Diajukan" },
  { value: "disetujui", label: "Disetujui" },
  { value: "dipinjam", label: "Dipinjam" },
  { value: "menunggu_konfirmasi", label: "Menunggu konfirmasi" },
  { value: "selesai", label: "Selesai" },
];

export const HISTORY_FILTERS: Array<{ value: string; label: string }> = [
  { value: "", label: "Semua" },
  { value: "selesai", label: "Selesai" },
  { value: "ditolak", label: "Ditolak" },
  { value: "dibatalkan", label: "Dibatalkan" },
];

export const RATING_LABELS = [
  { n: 5, label: "Sangat baik" },
  { n: 4, label: "Baik" },
  { n: 3, label: "Cukup" },
  { n: 2, label: "Kurang" },
  { n: 1, label: "Buruk" },
] as const;
