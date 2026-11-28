<ins>
<h1 align="center"> Class Diagram </h1>
</ins>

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

## Deskripsi Setiap Classes
1. <b>User:</b> Merepresentasikan akun mahasiswa atau administrator yang menggunakan aplikasi BorrowMate.
   -  Atribut Utama: `Id`, `Username`, `Email`, `PasswordHash`, `FullName`, `Nim`, `PhoneNumber`, `Role`, `isActive`, dan `CreatedAt`.
   -  Operasi Utama: `Register()`, `Login()`, dan `LogOut()` untuk manajemen sesi autentikasi serta `updateProfile()` untuk memperbarui informasi profil pengguna.

2. <b>Category:</b> Berfungsi untuk mengelompokkan barang pinjaman berdasarkan jenisnya agar katalog mudah ditelusuri dan dimoderasi.
   -  Atribut utama: `id`, `Name`, `slug` `description` dan `createdAt`.
   -  Operasi Utama: `create()` `update()` `delete()` dan `listAll()` untuk pengelolaan daftar kategori
  
3. <b>Item:</b> Merupakan entitas yang merepresentasikan barang yang dipublikasikan ileh pemilik untuk dipinjamkan kepada mahasiswa lain.
   -  Atribut Utama: `Id`, `OwnerId`, `CategoryId`, `Title`, `Description`, `Condition`, `PickupLocation`, `BorrowingRules`, `IsAvailable`, `CreatedAt`, dan `UpdatedAt`.
   - Operasi Utama: `CreateItem()`, `UpdateItem()`, dan `DeleteItem()` untuk operasi CRUD barang; `TogglAvailability()` untuk mengatur status ketersediaan barang; serta `GetPrimaryImage()` untuk mengambil foto sampul utama barang di katalog.
