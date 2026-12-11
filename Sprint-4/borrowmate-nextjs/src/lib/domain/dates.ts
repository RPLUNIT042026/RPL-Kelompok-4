const MONTHS = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

export function parseIsoDate(value: string | null | undefined): Date | null {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const [y, m, d] = value.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (
    dt.getUTCFullYear() !== y ||
    dt.getUTCMonth() !== m - 1 ||
    dt.getUTCDate() !== d
  ) {
    return null;
  }
  return dt;
}

export function todayIsoDate(): string {
  const now = new Date();
  const offsetMs = 7 * 60 * 60 * 1000; // WIB (Asia/Jakarta)
  const wib = new Date(now.getTime() + offsetMs);
  return wib.toISOString().slice(0, 10);
}

export function diffDays(startIso: string, endIso: string): number {
  const a = parseIsoDate(startIso);
  const b = parseIsoDate(endIso);
  if (!a || !b) return 0;
  return Math.round((b.getTime() - a.getTime()) / 86_400_000);
}

export function fmtDate(input: string | Date): string {
  const d = typeof input === "string" ? parseIsoDate(input.slice(0, 10)) ?? new Date(input) : input;
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

export function fmtPeriod(startIso: string, endIso: string): string {
  const a = parseIsoDate(startIso);
  const b = parseIsoDate(endIso);
  if (!a || !b) return `${startIso} – ${endIso}`;
  if (a.getUTCFullYear() === b.getUTCFullYear() && a.getUTCMonth() === b.getUTCMonth()) {
    return `${a.getUTCDate()}–${b.getUTCDate()} ${MONTHS[a.getUTCMonth()]} ${a.getUTCFullYear()}`;
  }
  return `${fmtDate(a)} – ${fmtDate(b)}`;
}

export function fmtDatetime(isoString: string): string {
  const d = new Date(isoString);
  const wib = new Date(d.getTime() + 7 * 60 * 60 * 1000);
  const hh = String(wib.getUTCHours()).padStart(2, "0");
  const mm = String(wib.getUTCMinutes()).padStart(2, "0");
  return `${fmtDate(wib)}, ${hh}.${mm}`;
}

export function isTransactionLate(
  status: string,
  endDate: string,
  returnedAt: string | null
): boolean {
  const today = todayIsoDate();
  if (status === "dipinjam" || status === "menunggu_konfirmasi") {
    return today > endDate;
  }
  if (status === "selesai" && returnedAt) {
    return returnedAt > endDate;
  }
  return false;
}
