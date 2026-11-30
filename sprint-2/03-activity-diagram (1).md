# 🔄 Activity Diagram (Wajib)

Menggambarkan alur proses bisnis dari awal hingga selesai secara berurutan.

## 1. Alur Unggah Barang

Pemilik mengisi detail barang, harga/jaminan (jika ada), dan syarat pinjam. Setelah informasi barang diisi dan dinyatakan lengkap, sistem menyimpan data sehingga barang tersedia untuk dipinjam.

### Activity Diagram Alur Unggah Barang (dengan aktor dan simbol)

```mermaid
flowchart TD
    A((Mulai)) --> B[Pemilik mengisi detail barang]
    B --> C[Menentukan harga atau jaminan jika ada]
    C --> D[Mengisi syarat pinjam]
    D --> E{Informasi sudah lengkap?}
    E -- Tidak --> B
    E -- Ya --> F[Sistem menyimpan data barang]
    F --> G[Sistem menampilkan barang tersedia untuk dipinjam]
    G --> H(((Selesai)))

    subgraph Pemilik
        B
        C
        D
        E
    end
    subgraph Sistem
        F
        G
    end
```

## 2. Alur Transaksi Peminjaman

Peminjam mencari barang dan mengajukan tanggal pinjam. Sistem meneruskan permintaan kepada pemilik. Jika disetujui, peminjam dan pemilik melakukan serah terima barang, kemudian barang dikembalikan dan sistem memperbarui status transaksi.

### Activity Diagram Alur Transaksi Peminjaman (dengan aktor dan simbol)

```mermaid
flowchart TD
    A((Mulai)) --> B[Peminjam mencari barang]
    B --> C[Peminjam mengajukan tanggal pinjam]
    C --> D[Sistem mengirim permintaan kepada pemilik]
    D --> E{Pemilik menyetujui permintaan?}

    E -- Tidak --> F[Sistem memberikan informasi penolakan]
    F --> G(((Selesai)))

    E -- Ya --> H[Pemilik menyetujui peminjaman]
    H --> I[Peminjam dan pemilik melakukan serah terima barang]
    I --> J[Peminjam menggunakan barang]
    J --> K[Peminjam mengembalikan barang]
    K --> L[Pemilik menerima barang]
    L --> M[Sistem memperbarui status transaksi]
    M --> N(((Selesai)))

    subgraph Peminjam
        B
        C
        I
        J
        K
    end
    subgraph Pemilik
        E
        H
        L
    end
    subgraph Sistem
        D
        F
        M
    end
```

## 3. Aktor dalam Activity Diagram

| Aktor | Tanggung jawab |
|---|---|
| Pemilik | Mengunggah barang, menentukan harga/jaminan dan syarat pinjam, menyetujui atau menolak permintaan, serta menerima pengembalian barang. |
| Peminjam | Mencari barang, mengajukan tanggal pinjam, menerima/ menggunakan barang, dan mengembalikan barang. |
| Sistem | Menyimpan data barang, menampilkan barang yang tersedia, meneruskan permintaan kepada pemilik, memberikan informasi penolakan, dan memperbarui status transaksi. |

## 4. Keterangan Simbol Activity Diagram

| No. | Nama Simbol | Bentuk / sintaks Mermaid | Keterangan |
|---|---|---|---|
| 1 | Start State | `A((Mulai))` | Menandai awal aktivitas/proses. |
| 2 | End State | `A(((Selesai)))` | Menandai akhir aktivitas/proses. |
| 3 | Activity | Simbol pada foto (bentuk kapsul/rounded rectangle) | Menggambarkan aktivitas yang dilakukan oleh aktor atau sistem. |
| 4 | Transition | `A --> B` | Menunjukkan hubungan/alur antar simbol. |
| 5 | Decision | `A{Kondisi?}` | Menunjukkan percabangan berdasarkan kondisi, misalnya Ya/Tidak. |
| 6 | State | `A([Nama keadaan])` | Menunjukkan keadaan atau kondisi sistem. |
| 7 | Fork / Join | Bar tebal pada notasi UML Activity Diagram | Menunjukkan pemecahan atau penggabungan aktivitas paralel. |

**Catatan:** Mermaid memakai bentuk flowchart yang mendekati simbol pada referensi. Swimlane ditampilkan sebagai kelompok `subgraph` untuk memisahkan aktivitas Pemilik, Peminjam, dan Sistem. Simbol Fork/Join UML berupa bar tebal tidak direpresentasikan persis oleh flowchart Mermaid.
