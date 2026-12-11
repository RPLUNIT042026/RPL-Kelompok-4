export type UserRole = "mahasiswa" | "admin";

export type ItemCondition = "Baru" | "Sangat baik" | "Baik" | "Cukup";

export type TransactionStatus =
  | "diajukan"
  | "disetujui"
  | "dipinjam"
  | "menunggu_konfirmasi"
  | "selesai"
  | "ditolak"
  | "dibatalkan";

export type TransactionAction =
  | "setujui"
  | "tolak"
  | "batalkan"
  | "serah_terima"
  | "tandai_kembali"
  | "konfirmasi_kembali";

export type PartyRole = "pemilik" | "peminjam" | "pengamat";

export interface Profile {
  id: string;
  email: string;
  username: string;
  full_name: string;
  nim: string | null;
  phone_number: string;
  role: UserRole;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  description: string;
  created_at: string;
  item_count?: number;
}

export interface ItemImage {
  id: number;
  item_id: number;
  storage_path: string;
  public_url: string;
  caption: string;
  is_primary: boolean;
  sort_order: number;
  uploaded_at: string;
}

export interface Item {
  id: number;
  owner_id: string;
  category_id: number;
  title: string;
  description: string;
  condition: ItemCondition;
  pickup_location: string;
  borrowing_rules: string;
  is_available: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  owner?: Profile;
  category?: Category;
  images?: ItemImage[];
  on_loan?: boolean;
  tx_count?: number;
}

export interface Transaction {
  id: number;
  item_id: number;
  borrower_id: string;
  start_date: string;
  end_date: string;
  purpose: string;
  status: TransactionStatus;
  decision_note: string;
  return_note: string;
  returned_at: string | null;
  created_at: string;
  updated_at: string;
  item?: Item;
  borrower?: Profile;
}

export interface TransactionEvent {
  id: number;
  transaction_id: number;
  status: TransactionStatus;
  actor_id: string | null;
  note: string;
  created_at: string;
}

export interface Review {
  id: number;
  transaction_id: number;
  reviewer_id: string;
  reviewee_id: string;
  rating: number;
  comment: string;
  created_at: string;
  reviewer?: Profile;
}

export interface NotificationItem {
  id: number;
  recipient_id: string;
  message: string;
  url: string;
  is_read: boolean;
  created_at: string;
}
