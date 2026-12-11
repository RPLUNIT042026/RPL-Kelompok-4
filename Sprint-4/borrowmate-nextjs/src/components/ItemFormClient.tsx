"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Upload } from "lucide-react";
import { AlertBanner } from "@/components/AlertBanner";
import { CONDITION_CHOICES } from "@/lib/domain/constants";
import type { Category, Item } from "@/lib/domain/types";

export function ItemFormClient({
  categories,
  item,
}: {
  categories: Category[];
  item?: Item;
}) {
  const router = useRouter();
  const isEdit = Boolean(item);

  const [title, setTitle] = useState(item?.title ?? "");
  const [description, setDescription] = useState(item?.description ?? "");
  const [category, setCategory] = useState(item?.category?.name ?? "");
  const [condition, setCondition] = useState<string>(item?.condition ?? "");
  const [pickupLocation, setPickupLocation] = useState(item?.pickup_location ?? "");
  const [borrowingRules, setBorrowingRules] = useState(item?.borrowing_rules ?? "");
  const [deleteIds, setDeleteIds] = useState<number[]>([]);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  function toggleDelete(photoId: number) {
    setDeleteIds((prev) =>
      prev.includes(photoId) ? prev.filter((id) => id !== photoId) : [...prev, photoId]
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setErrors({});

    const fd = new FormData();
    fd.append("title", title);
    fd.append("description", description);
    fd.append("category", category);
    fd.append("condition", condition);
    fd.append("pickup_location", pickupLocation);
    fd.append("borrowing_rules", borrowingRules);
    for (const id of deleteIds) {
      fd.append("delete_photo", String(id));
    }
    for (const file of selectedFiles) {
      fd.append("photos", file);
    }

    try {
      const res = await fetch(isEdit ? `/api/items/${item!.id}` : "/api/items", {
        method: isEdit ? "PATCH" : "POST",
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        setErrors(data.errors ?? { form: data.error ?? "Gagal menyimpan barang." });
        return;
      }
      router.push("/barang-saya");
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="card space-y-5 p-6" noValidate>
      {errors.form && <AlertBanner variant="error" message={errors.form} />}

      <div>
        <label htmlFor="title" className="field-label">
          Nama barang
        </label>
        <input
          id="title"
          type="text"
          className={`field-input ${errors.title ? "field-input-error" : ""}`}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
        />
        {errors.title && <p className="field-error">{errors.title}</p>}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="category" className="field-label">
            Kategori
          </label>
          <select
            id="category"
            className={`field-input ${errors.category ? "field-input-error" : ""}`}
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            required
          >
            <option value="">Pilih kategori</option>
            {categories.map((c) => (
              <option key={c.id} value={c.name}>
                {c.name}
              </option>
            ))}
          </select>
          {errors.category && <p className="field-error">{errors.category}</p>}
        </div>

        <div>
          <label htmlFor="condition" className="field-label">
            Kondisi barang
          </label>
          <select
            id="condition"
            className={`field-input ${errors.condition ? "field-input-error" : ""}`}
            value={condition}
            onChange={(e) => setCondition(e.target.value)}
            required
          >
            <option value="">Pilih kondisi</option>
            {CONDITION_CHOICES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          {errors.condition && <p className="field-error">{errors.condition}</p>}
        </div>
      </div>

      <div>
        <label htmlFor="description" className="field-label">
          Deskripsi
        </label>
        <textarea
          id="description"
          rows={4}
          className={`field-input ${errors.description ? "field-input-error" : ""}`}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          required
        />
        {errors.description && <p className="field-error">{errors.description}</p>}
      </div>

      <div>
        <label htmlFor="pickup_location" className="field-label">
          Lokasi pengambilan
        </label>
        <input
          id="pickup_location"
          type="text"
          className={`field-input ${errors.pickup_location ? "field-input-error" : ""}`}
          value={pickupLocation}
          onChange={(e) => setPickupLocation(e.target.value)}
          placeholder="Contoh: Gedung Fasilkom Lt. 2"
          required
        />
        {errors.pickup_location && <p className="field-error">{errors.pickup_location}</p>}
      </div>

      <div>
        <label htmlFor="borrowing_rules" className="field-label">
          Aturan peminjaman (opsional)
        </label>
        <textarea
          id="borrowing_rules"
          rows={3}
          className="field-input"
          value={borrowingRules}
          onChange={(e) => setBorrowingRules(e.target.value)}
          placeholder="Satu aturan per baris."
        />
      </div>

      {isEdit && item?.images && item.images.length > 0 && (
        <div>
          <p className="field-label">Foto saat ini (centang untuk menghapus)</p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {item.images.map((img) => (
              <label
                key={img.id}
                className="flex cursor-pointer flex-col gap-1 rounded-xl border border-pine/20 p-2"
              >
                <img
                  src={img.public_url}
                  alt={img.caption || item.title}
                  className="aspect-[4/3] w-full rounded-lg object-cover"
                />
                <span className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={deleteIds.includes(img.id)}
                    onChange={() => toggleDelete(img.id)}
                    className="h-4 w-4 accent-pine"
                  />
                  Hapus foto
                </span>
              </label>
            ))}
          </div>
        </div>
      )}

      <div>
        <label htmlFor="photos" className="field-label">
          {isEdit ? "Tambah foto baru" : "Foto barang (minimal 1)"}
        </label>
        <label
          htmlFor="photos"
          className="flex cursor-pointer items-center gap-3 rounded-xl border-2 border-dashed border-pine-border bg-mist/60 px-4 py-4 text-pine hover:bg-mist"
        >
          <Upload className="h-5 w-5 shrink-0" aria-hidden="true" />
          <span className="text-sm font-medium">
            {selectedFiles.length > 0
              ? `${selectedFiles.length} foto dipilih: ${selectedFiles.map((f) => f.name).join(", ")}`
              : "Pilih file JPG atau PNG (maks. 2 MB per foto)"}
          </span>
          <input
            id="photos"
            type="file"
            accept="image/jpeg,image/png"
            multiple
            className="sr-only"
            onChange={(e) => setSelectedFiles(Array.from(e.target.files ?? []))}
          />
        </label>
        {errors.photos && <p className="field-error">{errors.photos}</p>}
      </div>

      <button type="submit" disabled={loading} className="btn btn-primary">
        {loading ? "Menyimpan..." : isEdit ? "Simpan perubahan" : "Tambahkan barang"}
      </button>
    </form>
  );
}
