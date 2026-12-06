/* Peningkatan progresif BorrowMate. Semua halaman tetap berfungsi tanpa JavaScript. */
(function () {
  "use strict";

  // 1. Konfirmasi sebelum aksi yang menghapus atau membatalkan
  document.addEventListener("submit", function (e) {
    var msg = e.target.getAttribute && e.target.getAttribute("data-confirm");
    if (msg && !window.confirm(msg)) e.preventDefault();
  });

  // 2. Ringkasan durasi pada formulir pengajuan (BR-03 dan BR-04)
  var form = document.querySelector("[data-loan-form]");
  if (form) {
    var start = form.querySelector("#start_date");
    var end = form.querySelector("#end_date");
    var out = form.querySelector("[data-loan-summary]");
    var max = parseInt(form.getAttribute("data-max-days"), 10) || 7;
    var update = function () {
      if (!start.value || !end.value) {
        out.textContent = "Durasi akan dihitung setelah kedua tanggal dipilih.";
        return;
      }
      var days = Math.round((new Date(end.value) - new Date(start.value)) / 86400000);
      if (days <= 0) out.textContent = "Tanggal kembali harus setelah tanggal pinjam.";
      else if (days > max) out.textContent = "Durasi " + days + " hari melebihi batas maksimal " + max + " hari.";
      else out.textContent = "Durasi peminjaman: " + days + " hari.";
    };
    start.addEventListener("change", update);
    end.addEventListener("change", update);
    update();
  }

  // 3. Menampilkan nama foto yang dipilih
  var input = document.querySelector("[data-photo-input]");
  var names = document.querySelector("[data-photo-names]");
  if (input && names) {
    input.addEventListener("change", function () {
      var list = Array.prototype.map.call(input.files, function (f) {
        return f.name + " (" + Math.round(f.size / 1024) + " KB)";
      });
      names.textContent = list.length ? list.length + " foto dipilih: " + list.join(", ") : "Belum ada foto dipilih.";
    });
  }
})();
