export function toWhatsAppUrl(phone: string | null | undefined): string | null {
  if (!phone) return null;
  const digits = phone.replace(/[^\d+]/g, "");
  if (!digits) return null;

  let normalized = digits.startsWith("+") ? digits.slice(1) : digits;
  if (normalized.startsWith("0")) {
    normalized = `62${normalized.slice(1)}`;
  }
  if (!/^\d{8,15}$/.test(normalized)) return null;
  return `https://wa.me/${normalized}`;
}
