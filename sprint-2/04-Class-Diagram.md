# Class Diagram

## Visualisasi Diagram

``` mermaid
classDiagram
    direction RL
    class User {
        +int id
        +String username
        +String email
        +String passwordHash
        +String fullName
        +String nim
        +String phoneNumber
        +String role
        +bool isActive
        +DateTime createdAt
        +register() bool
        +login(email, password) bool
        +logout() void
        +updateProfile(data) bool
    }
    class Category {
        +int id
        +String name
        +String slug
        +String description
        +DateTime createdAt
        +create() Category
        +update(data) bool
        +delete() bool
        +listAll() List~Category~
    }
    class Item {
        +int id
        +int ownerId
        +int categoryId
        +String title
        +String description
        +String condition
        +String pickupLocation
        +String borrowingRules
        +bool isAvailable
        +DateTime createdAt
        +DateTime updatedAt
        +createItem(data) Item
        +updateItem(data) bool
        +deleteItem() bool
        +toggleAvailability(status) void
        +getPrimaryImage() ItemImage
    }
    class ItemImage {
        +int id
        +int itemId
        +String imageUrl
        +String caption
        +bool isPrimary
        +int sortOrder
        +DateTime uploadedAt
        +upload() bool
        +setAsPrimary() void
        +remove() bool
    }
    class CatalogService {
        +searchItems(keyword, categoryId, onlyAvailable) List~Item~
        +filterByCategory(categoryId) List~Item~
        +filterByAvailability(isAvailable) List~Item~
        +getCatalogDetail(itemId) Item
    }
    User "1" --> "0..*" Item : memiliki (owns)
    Category "1" --> "0..*" Item : mengelompokkan (categorizes)
    Item "1" --> "0..*" ItemImage : memiliki (has)
    CatalogService ..> Item : mencari & memfilter
    CatalogService ..> Category : memfilter berdasarkan kategori
   end
```

## Ringkasan Kelas

- **User:** Mengelola data akun pengguna, autentikasi (`register`, `login`, `logout`), dan pembaruan profil.
- **Category:** Mengelompokkan barang pinjaman dan mendukung pengelolaan kategori.
- **Item:** Merepresentasikan barang milik pengguna beserta detail kondisi, lokasi pengambilan, aturan peminjaman, ketersediaan, dan operasi CRUD.
- **ItemImage:** Menyimpan daftar foto tiap barang, urutan tampil, dan penanda foto utama.
- **CatalogService:** Menangani logika pencarian kata kunci, filter kategori, filter ketersediaan, dan detail katalog.
