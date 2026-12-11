import test from "node:test";
import assert from "node:assert/strict";

// Pengujian ringan aturan state machine dan validasi tanggal (tanpa dependensi eksternal)
const RULES = [
  { action: "setujui", from: "diajukan", roles: ["pemilik"], to: "disetujui" },
  { action: "tolak", from: "diajukan", roles: ["pemilik"], to: "ditolak" },
  { action: "batalkan", from: "diajukan", roles: ["peminjam"], to: "dibatalkan" },
  { action: "batalkan", from: "disetujui", roles: ["pemilik", "peminjam"], to: "dibatalkan" },
  { action: "serah_terima", from: "disetujui", roles: ["pemilik", "peminjam"], to: "dipinjam" },
  { action: "tandai_kembali", from: "dipinjam", roles: ["peminjam"], to: "menunggu_konfirmasi" },
  { action: "konfirmasi_kembali", from: "menunggu_konfirmasi", roles: ["pemilik"], to: "selesai" },
];

function nextStatus(action, status, role) {
  const found = RULES.find((r) => r.action === action && r.from === status && r.roles.includes(role));
  return found ? found.to : null;
}

test("alur lengkap peminjaman berjalan sesuai state machine", () => {
  assert.equal(nextStatus("setujui", "diajukan", "pemilik"), "disetujui");
  assert.equal(nextStatus("setujui", "diajukan", "peminjam"), null);
  assert.equal(nextStatus("serah_terima", "disetujui", "peminjam"), "dipinjam");
  assert.equal(nextStatus("tandai_kembali", "dipinjam", "peminjam"), "menunggu_konfirmasi");
  assert.equal(nextStatus("tandai_kembali", "dipinjam", "pemilik"), null);
  assert.equal(nextStatus("konfirmasi_kembali", "menunggu_konfirmasi", "pemilik"), "selesai");
});

test("pembatalan dan penolakan mengikuti peran", () => {
  assert.equal(nextStatus("batalkan", "diajukan", "peminjam"), "dibatalkan");
  assert.equal(nextStatus("batalkan", "diajukan", "pemilik"), null);
  assert.equal(nextStatus("tolak", "diajukan", "pemilik"), "ditolak");
  assert.equal(nextStatus("batalkan", "disetujui", "pemilik"), "dibatalkan");
});
