-- Data awal kategori agar barang dapat langsung ditambahkan setelah setup.
INSERT INTO public.categories (name, slug, description)
VALUES
  ('Elektronik', 'elektronik', 'Kamera, proyektor, kabel, tripod, dan perangkat elektronik kuliah.'),
  ('Buku & Catatan', 'buku-catatan', 'Buku teks kuliah, modul praktikum, dan referensi belajar.'),
  ('Alat Laboratorium', 'alat-laboratorium', 'Multimeter, jas lab, kalkulator ilmiah, dan perlengkapan praktik.'),
  ('Olahraga', 'olahraga', 'Raket, bola, matras, dan perlengkapan olahraga kampus.'),
  ('Perlengkapan Acara', 'perlengkapan-acara', 'Papan tulis portabel, mic, standing banner, dan kebutuhan organisasi.')
ON CONFLICT (name) DO NOTHING;
