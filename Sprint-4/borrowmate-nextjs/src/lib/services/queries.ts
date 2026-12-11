import { FINAL_STATUSES, ON_LOAN_STATUSES } from "@/lib/domain/workflow";
import type {
  Category,
  Item,
  NotificationItem,
  PartyRole,
  Profile,
  Review,
  Transaction,
  TransactionEvent,
  TransactionStatus,
} from "@/lib/domain/types";
import { createServerSupabase } from "@/lib/supabase/server";

const ITEM_SELECT = `
  *,
  owner:profiles!items_owner_id_fkey(id, email, username, full_name, nim, phone_number, role, is_active),
  category:categories!items_category_id_fkey(id, name, slug, description),
  images:item_images(id, item_id, storage_path, public_url, caption, is_primary, sort_order, uploaded_at)
`;

const TX_SELECT = `
  *,
  borrower:profiles!transactions_borrower_id_fkey(id, email, username, full_name, nim, phone_number),
  item:items!transactions_item_id_fkey(
    *,
    owner:profiles!items_owner_id_fkey(id, email, username, full_name, nim, phone_number),
    category:categories!items_category_id_fkey(id, name, slug),
    images:item_images(id, item_id, public_url, is_primary, sort_order)
  )
`;

function sortItemImages(item: Item): Item {
  if (item.images) {
    item.images = [...item.images].sort(
      (a, b) => Number(b.is_primary) - Number(a.is_primary) || a.sort_order - b.sort_order || a.id - b.id
    );
  }
  return item;
}

export function getCoverImage(item: Item) {
  if (!item.images?.length) return null;
  return item.images.find((img) => img.is_primary) ?? item.images[0];
}

export async function getUnreadNotificationCount(userId: string): Promise<number> {
  const supabase = await createServerSupabase();
  const { count } = await supabase
    .from("notifications")
    .select("id", { count: "exact", head: true })
    .eq("recipient_id", userId)
    .eq("is_read", false);
  return count ?? 0;
}

export async function getCatalogData(opts: {
  q?: string;
  categoryId?: number | null;
  onlyAvailable?: boolean;
}) {
  const supabase = await createServerSupabase();

  let query = supabase
    .from("items")
    .select(ITEM_SELECT)
    .eq("is_active", true)
    .eq("is_available", true)
    .order("created_at", { ascending: false });

  if (opts.categoryId) {
    query = query.eq("category_id", opts.categoryId);
  }
  if (opts.q) {
    const term = opts.q.replace(/[%_]/g, "");
    query = query.or(`title.ilike.%${term}%,description.ilike.%${term}%`);
  }

  const [{ data: rawItems }, { data: categories }, { data: onLoanRows }] = await Promise.all([
    query,
    supabase.from("categories").select("*").order("name"),
    supabase.from("transactions").select("item_id").in("status", ON_LOAN_STATUSES),
  ]);

  const onLoanSet = new Set((onLoanRows ?? []).map((r) => r.item_id as number));
  let items = ((rawItems ?? []) as Item[]).map((it) => ({
    ...sortItemImages(it),
    on_loan: onLoanSet.has(it.id),
  }));

  if (opts.onlyAvailable) {
    items = items.filter((it) => !it.on_loan);
  }

  return {
    items,
    categories: (categories ?? []) as Category[],
  };
}

export async function getItemDetail(itemId: number, viewer: Profile) {
  const supabase = await createServerSupabase();
  const { data } = await supabase.from("items").select(ITEM_SELECT).eq("id", itemId).single();
  if (!data) return null;

  const item = sortItemImages(data as Item);
  if (!item.is_active && item.owner_id !== viewer.id && viewer.role !== "admin") {
    return null;
  }

  const { count } = await supabase
    .from("transactions")
    .select("id", { count: "exact", head: true })
    .eq("item_id", itemId)
    .in("status", ON_LOAN_STATUSES);

  return {
    ...item,
    on_loan: (count ?? 0) > 0,
  };
}

export async function getMyItems(userId: string) {
  const supabase = await createServerSupabase();
  const [{ data: rawItems }, { data: txRows }] = await Promise.all([
    supabase
      .from("items")
      .select(ITEM_SELECT)
      .eq("owner_id", userId)
      .order("created_at", { ascending: false }),
    supabase.from("transactions").select("item_id, status"),
  ]);

  const txCountMap = new Map<number, number>();
  const onLoanSet = new Set<number>();
  for (const row of txRows ?? []) {
    const id = row.item_id as number;
    txCountMap.set(id, (txCountMap.get(id) ?? 0) + 1);
    if (ON_LOAN_STATUSES.includes(row.status as TransactionStatus)) {
      onLoanSet.add(id);
    }
  }

  return ((rawItems ?? []) as Item[]).map((it) => ({
    ...sortItemImages(it),
    tx_count: txCountMap.get(it.id) ?? 0,
    on_loan: onLoanSet.has(it.id),
  }));
}

export async function getAllCategories(): Promise<Category[]> {
  const supabase = await createServerSupabase();
  const { data } = await supabase.from("categories").select("*").order("name");
  return (data ?? []) as Category[];
}

export async function getMyRequests(userId: string, statusFilter = "") {
  const supabase = await createServerSupabase();
  let query = supabase
    .from("transactions")
    .select(TX_SELECT)
    .eq("borrower_id", userId)
    .order("created_at", { ascending: false });

  if (statusFilter) {
    query = query.eq("status", statusFilter);
  }
  const { data } = await query;
  return (data ?? []) as Transaction[];
}

export async function getIncomingRequests(userId: string) {
  const supabase = await createServerSupabase();
  const { data } = await supabase
    .from("transactions")
    .select(TX_SELECT)
    .eq("status", "diajukan")
    .order("created_at", { ascending: false });

  return ((data ?? []) as Transaction[]).filter((tx) => tx.item?.owner_id === userId);
}

export async function getHistory(userId: string, statusFilter = "") {
  const supabase = await createServerSupabase();
  let query = supabase
    .from("transactions")
    .select(TX_SELECT)
    .in("status", FINAL_STATUSES)
    .order("created_at", { ascending: false });

  if (statusFilter && FINAL_STATUSES.includes(statusFilter as TransactionStatus)) {
    query = query.eq("status", statusFilter);
  }

  const { data } = await query;
  return ((data ?? []) as Transaction[]).filter(
    (tx) => tx.borrower_id === userId || tx.item?.owner_id === userId
  );
}

export async function getTransactionDetail(txId: number, viewer: Profile) {
  const supabase = await createServerSupabase();
  const { data: txData } = await supabase
    .from("transactions")
    .select(TX_SELECT)
    .eq("id", txId)
    .single();

  if (!txData) return null;
  const tx = txData as Transaction;
  const isOwner = tx.item?.owner_id === viewer.id;
  const isBorrower = tx.borrower_id === viewer.id;
  if (!isOwner && !isBorrower && viewer.role !== "admin") {
    return null;
  }

  const role: PartyRole = isOwner ? "pemilik" : isBorrower ? "peminjam" : "pengamat";

  const [{ data: events }, { data: existingReview }] = await Promise.all([
    supabase
      .from("transaction_events")
      .select("*")
      .eq("transaction_id", txId)
      .order("created_at", { ascending: true })
      .order("id", { ascending: true }),
    supabase
      .from("reviews")
      .select("id")
      .eq("transaction_id", txId)
      .eq("reviewer_id", viewer.id)
      .maybeSingle(),
  ]);

  return {
    tx,
    role,
    events: (events ?? []) as TransactionEvent[],
    alreadyReviewed: Boolean(existingReview),
  };
}

export async function getProfileReviews(userId: string) {
  const supabase = await createServerSupabase();
  const { data } = await supabase
    .from("reviews")
    .select("*, reviewer:profiles!reviews_reviewer_id_fkey(id, full_name, username)")
    .eq("reviewee_id", userId)
    .order("created_at", { ascending: false });

  const reviews = (data ?? []) as Review[];
  const count = reviews.length;
  const avg = count
    ? (reviews.reduce((sum, r) => sum + r.rating, 0) / count).toFixed(1).replace(".", ",")
    : "";

  return {
    reviews: reviews.slice(0, 3),
    ratingCount: count,
    ratingAvg: avg,
  };
}

export async function getNotifications(userId: string): Promise<NotificationItem[]> {
  const supabase = await createServerSupabase();
  const { data } = await supabase
    .from("notifications")
    .select("*")
    .eq("recipient_id", userId)
    .order("created_at", { ascending: false })
    .limit(50);
  return (data ?? []) as NotificationItem[];
}

export async function getAdminDashboardData() {
  const supabase = await createServerSupabase();
  const [{ count: userTotal }, { count: itemTotal }, { data: txRows }] = await Promise.all([
    supabase.from("profiles").select("id", { count: "exact", head: true }),
    supabase.from("items").select("id", { count: "exact", head: true }),
    supabase.from("transactions").select("status"),
  ]);

  const statuses: TransactionStatus[] = [
    "diajukan",
    "disetujui",
    "dipinjam",
    "menunggu_konfirmasi",
    "selesai",
    "ditolak",
    "dibatalkan",
  ];
  const counts: Record<TransactionStatus, number> = {
    diajukan: 0,
    disetujui: 0,
    dipinjam: 0,
    menunggu_konfirmasi: 0,
    selesai: 0,
    ditolak: 0,
    dibatalkan: 0,
  };
  for (const row of txRows ?? []) {
    const s = row.status as TransactionStatus;
    if (s in counts) counts[s] += 1;
  }
  const total = txRows?.length ?? 0;

  return {
    stats: {
      user_total: userTotal ?? 0,
      item_total: itemTotal ?? 0,
      tx_total: total,
    },
    perStatus: statuses.map((key) => ({
      key,
      count: counts[key],
      percent: Math.round((counts[key] * 100) / (total || 1)),
    })),
  };
}

export async function getAdminCategoriesData() {
  const supabase = await createServerSupabase();
  const [{ data: categories }, { data: items }] = await Promise.all([
    supabase.from("categories").select("*").order("name"),
    supabase.from("items").select("category_id"),
  ]);

  const countMap = new Map<number, number>();
  for (const it of items ?? []) {
    const cid = it.category_id as number;
    countMap.set(cid, (countMap.get(cid) ?? 0) + 1);
  }

  return ((categories ?? []) as Category[]).map((c) => ({
    ...c,
    item_count: countMap.get(c.id) ?? 0,
  }));
}

export async function getAdminModerationData() {
  const supabase = await createServerSupabase();
  const [{ data: users }, { data: items }] = await Promise.all([
    supabase
      .from("profiles")
      .select("*")
      .neq("role", "admin")
      .order("full_name")
      .order("username"),
    supabase.from("items").select(ITEM_SELECT).order("created_at", { ascending: false }),
  ]);

  return {
    users: (users ?? []) as Profile[],
    items: (items ?? []) as Item[],
  };
}
