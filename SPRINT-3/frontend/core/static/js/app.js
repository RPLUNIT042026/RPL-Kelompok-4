/* Peningkatan progresif BorrowMate. Semua halaman tetap berfungsi tanpa JavaScript. */
(function () {
  "use strict";

  // 1. Efek bayangan header saat halaman digulir
  var header = document.querySelector("[data-header]");
  if (header) {
    var onScroll = function () {
      header.classList.toggle("is-scrolled", window.scrollY > 8);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  // 2. Tutup notifikasi/alert secara halus
  document.addEventListener("click", function (e) {
    var btn = e.target.closest && e.target.closest("[data-dismiss-alert]");
    if (!btn) return;
    var alertBox = btn.closest(".alert");
    if (!alertBox) return;
    alertBox.classList.add("is-hiding");
    window.setTimeout(function () {
      if (alertBox.parentNode) alertBox.parentNode.removeChild(alertBox);
    }, 220);
  });

  // 3. Dialog konfirmasi kustom sebelum aksi hapus/batal/moderasi
  var confirmDialog = document.getElementById("bm-confirm-dialog");
  var confirmMessage = document.getElementById("bm-confirm-message");
  var confirmAccept = document.getElementById("bm-confirm-accept");
  var confirmCancel = document.getElementById("bm-confirm-cancel");
  var pendingForm = null;

  document.addEventListener("submit", function (e) {
    var form = e.target;
    var msg = form.getAttribute && form.getAttribute("data-confirm");
    if (!msg) return;
    if (form.dataset.confirmed === "1") {
      form.dataset.confirmed = "";
      return;
    }
    if (confirmDialog && typeof confirmDialog.showModal === "function" && confirmMessage) {
      e.preventDefault();
      pendingForm = form;
      confirmMessage.textContent = msg;
      confirmDialog.showModal();
    } else if (!window.confirm(msg)) {
      e.preventDefault();
    }
  });

  if (confirmDialog && confirmAccept && confirmCancel) {
    confirmCancel.addEventListener("click", function () {
      pendingForm = null;
      confirmDialog.close();
    });
    confirmAccept.addEventListener("click", function () {
      if (pendingForm) {
        var target = pendingForm;
        pendingForm = null;
        target.dataset.confirmed = "1";
        confirmDialog.close();
        target.submit();
      } else {
        confirmDialog.close();
      }
    });
    confirmDialog.addEventListener("click", function (e) {
      if (e.target === confirmDialog) {
        pendingForm = null;
        confirmDialog.close();
      }
    });
  }

  // 4. Filter katalog otomatis saat memilih kategori atau checkbox tersedia
  var catalogForm = document.querySelector("[data-catalog-form]");
  if (catalogForm) {
    var autoInputs = catalogForm.querySelectorAll("select, input[type='checkbox']");
    Array.prototype.forEach.call(autoInputs, function (el) {
      el.addEventListener("change", function () {
        catalogForm.submit();
      });
    });
  }

  // 5. Ringkasan durasi pada formulir pengajuan (BR-03 dan BR-04)
  var loanForm = document.querySelector("[data-loan-form]");
  if (loanForm) {
    var start = loanForm.querySelector("#start_date");
    var end = loanForm.querySelector("#end_date");
    var out = loanForm.querySelector("[data-loan-summary]");
    var max = parseInt(loanForm.getAttribute("data-max-days"), 10) || 7;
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

  // 6. Pratinjau foto langsung pada formulir barang
  var photoInput = document.querySelector("[data-photo-input]");
  var photoNames = document.querySelector("[data-photo-names]");
  var photoPreview = document.querySelector("[data-photo-preview]");
  if (photoInput && photoNames) {
    photoInput.addEventListener("change", function () {
      var files = Array.prototype.slice.call(photoInput.files || []);
      var list = files.map(function (f) {
        return f.name + " (" + Math.round(f.size / 1024) + " KB)";
      });
      photoNames.textContent = list.length ? list.length + " foto dipilih: " + list.join(", ") : "Belum ada foto dipilih.";
      if (photoPreview) {
        photoPreview.innerHTML = "";
        files.slice(0, 6).forEach(function (file, idx) {
          if (!file.type || file.type.indexOf("image/") !== 0) return;
          var item = document.createElement("div");
          item.className = "relative overflow-hidden rounded-xl border-2 " + (idx === 0 ? "border-pine" : "border-pine-border/50");
          var img = document.createElement("img");
          img.src = URL.createObjectURL(file);
          img.alt = "Pratinjau " + file.name;
          img.className = "bm-thumb-img";
          img.onload = function () { URL.revokeObjectURL(img.src); };
          item.appendChild(img);
          photoPreview.appendChild(item);
        });
      }
    });
  }

  // 7. Galeri interaktif di halaman detail barang
  var galleryLabel = document.querySelector("[data-gallery-label]");
  var galleryMain = document.querySelector("[data-gallery-main]");
  var galleryThumbs = document.querySelectorAll("[data-gallery-thumb]");
  if (galleryLabel && galleryThumbs.length) {
    Array.prototype.forEach.call(galleryThumbs, function (btn) {
      btn.addEventListener("click", function () {
        var num = btn.getAttribute("data-gallery-thumb");
        var url = btn.getAttribute("data-photo-url");
        if (galleryMain && url) galleryMain.src = url;
        galleryLabel.textContent = "Foto " + num + " dari " + galleryThumbs.length;
        Array.prototype.forEach.call(galleryThumbs, function (b) {
          b.setAttribute("aria-pressed", "false");
        });
        btn.setAttribute("aria-pressed", "true");
      });
    });
  }

  // 8. Modal edit kategori di halaman admin
  var catDialog = document.getElementById("bm-category-dialog");
  var catForm = document.getElementById("bm-category-form");
  var catName = document.getElementById("bm-cat-name");
  var catDesc = document.getElementById("bm-cat-desc");
  var catCancel = document.getElementById("bm-cat-cancel");

  if (catDialog && catForm && catName) {
    document.addEventListener("click", function (e) {
      var trigger = e.target.closest && e.target.closest("[data-edit-category]");
      if (!trigger) return;
      catForm.action = trigger.getAttribute("data-action") || "";
      catName.value = trigger.getAttribute("data-name") || "";
      if (catDesc) catDesc.value = trigger.getAttribute("data-description") || "";
      catDialog.showModal();
      catName.focus();
    });

    if (catCancel) {
      catCancel.addEventListener("click", function () {
        catDialog.close();
      });
    }
    catDialog.addEventListener("click", function (e) {
      if (e.target === catDialog) catDialog.close();
    });
  }
})();
