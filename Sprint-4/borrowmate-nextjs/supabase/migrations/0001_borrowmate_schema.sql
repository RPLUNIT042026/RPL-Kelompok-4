-- ============================================================================
-- BorrowMate: Skema PostgreSQL + RLS + RPC + Storage untuk Supabase
-- Migrasi penuh dari Django ORM (Sprint-3)
-- ============================================================================

-- 1. TABEL PROFILES (ekstensi auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL UNIQUE,
  username text NOT NULL UNIQUE,
  full_name text NOT NULL DEFAULT '',
  nim text UNIQUE,
  phone_number text NOT NULL DEFAULT '',
  role text NOT NULL DEFAULT 'mahasiswa' CHECK (role IN ('mahasiswa', 'admin')),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_profiles_nim ON public.profiles(nim);
CREATE INDEX IF NOT EXISTS idx_profiles_email_lower ON public.profiles(lower(email));

-- 2. TABEL CATEGORIES
CREATE TABLE IF NOT EXISTS public.categories (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name text NOT NULL UNIQUE,
  slug text NOT NULL UNIQUE,
  description text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 3. TABEL ITEMS
CREATE TABLE IF NOT EXISTS public.items (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  owner_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  category_id bigint NOT NULL REFERENCES public.categories(id) ON DELETE RESTRICT,
  title text NOT NULL,
  description text NOT NULL,
  condition text NOT NULL CHECK (condition IN ('Baru', 'Sangat baik', 'Baik', 'Cukup')),
  pickup_location text NOT NULL,
  borrowing_rules text NOT NULL DEFAULT '',
  is_available boolean NOT NULL DEFAULT true,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_items_owner ON public.items(owner_id);
CREATE INDEX IF NOT EXISTS idx_items_category ON public.items(category_id);
CREATE INDEX IF NOT EXISTS idx_items_active_avail ON public.items(is_active, is_available, created_at DESC);

-- 4. TABEL ITEM_IMAGES
CREATE TABLE IF NOT EXISTS public.item_images (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  item_id bigint NOT NULL REFERENCES public.items(id) ON DELETE CASCADE,
  storage_path text NOT NULL,
  public_url text NOT NULL,
  caption text NOT NULL DEFAULT '',
  is_primary boolean NOT NULL DEFAULT false,
  sort_order smallint NOT NULL DEFAULT 0,
  uploaded_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_item_images_item ON public.item_images(item_id, is_primary DESC, sort_order ASC);

-- 5. TABEL TRANSACTIONS
CREATE TABLE IF NOT EXISTS public.transactions (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  item_id bigint NOT NULL REFERENCES public.items(id) ON DELETE RESTRICT,
  borrower_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  start_date date NOT NULL,
  end_date date NOT NULL,
  purpose text NOT NULL,
  status text NOT NULL DEFAULT 'diajukan' CHECK (
    status IN ('diajukan', 'disetujui', 'dipinjam', 'menunggu_konfirmasi', 'selesai', 'ditolak', 'dibatalkan')
  ),
  decision_note text NOT NULL DEFAULT '',
  return_note text NOT NULL DEFAULT '',
  returned_at date,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT tx_end_after_start CHECK (end_date > start_date)
);

CREATE INDEX IF NOT EXISTS idx_transactions_item_status ON public.transactions(item_id, status);
CREATE INDEX IF NOT EXISTS idx_transactions_borrower ON public.transactions(borrower_id, created_at DESC);

-- 6. TABEL TRANSACTION_EVENTS
CREATE TABLE IF NOT EXISTS public.transaction_events (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  transaction_id bigint NOT NULL REFERENCES public.transactions(id) ON DELETE CASCADE,
  status text NOT NULL CHECK (
    status IN ('diajukan', 'disetujui', 'dipinjam', 'menunggu_konfirmasi', 'selesai', 'ditolak', 'dibatalkan')
  ),
  actor_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  note text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_tx_events_tx ON public.transaction_events(transaction_id, created_at ASC, id ASC);

-- 7. TABEL REVIEWS
CREATE TABLE IF NOT EXISTS public.reviews (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  transaction_id bigint NOT NULL REFERENCES public.transactions(id) ON DELETE CASCADE,
  reviewer_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  reviewee_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  rating smallint NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT review_unik_per_penulis UNIQUE (transaction_id, reviewer_id)
);

CREATE INDEX IF NOT EXISTS idx_reviews_reviewee ON public.reviews(reviewee_id, created_at DESC);

-- 8. TABEL NOTIFICATIONS
CREATE TABLE IF NOT EXISTS public.notifications (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  recipient_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  message text NOT NULL,
  url text NOT NULL DEFAULT '',
  is_read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_notifications_recipient_unread
  ON public.notifications(recipient_id, is_read, created_at DESC);

-- ============================================================================
-- TRIGGER UPDATED_AT OTOMATIS
-- ============================================================================
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_updated ON public.profiles;
CREATE TRIGGER trg_profiles_updated
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_items_updated ON public.items;
CREATE TRIGGER trg_items_updated
  BEFORE UPDATE ON public.items
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_transactions_updated ON public.transactions;
CREATE TRIGGER trg_transactions_updated
  BEFORE UPDATE ON public.transactions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- HELPER RLS
-- ============================================================================
CREATE OR REPLACE FUNCTION public.is_admin_user()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin' AND is_active = true
  );
$$;

-- ============================================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.item_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transaction_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- Profiles
CREATE POLICY "profiles_select_authenticated" ON public.profiles
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "profiles_update_own_or_admin" ON public.profiles
  FOR UPDATE TO authenticated USING (id = auth.uid() OR public.is_admin_user());

-- Categories
CREATE POLICY "categories_select_all" ON public.categories
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "categories_admin_write" ON public.categories
  FOR ALL TO authenticated USING (public.is_admin_user()) WITH CHECK (public.is_admin_user());

-- Items
CREATE POLICY "items_select_visible" ON public.items
  FOR SELECT TO authenticated
  USING (is_active = true OR owner_id = auth.uid() OR public.is_admin_user());
CREATE POLICY "items_insert_own" ON public.items
  FOR INSERT TO authenticated WITH CHECK (owner_id = auth.uid());
CREATE POLICY "items_update_own_or_admin" ON public.items
  FOR UPDATE TO authenticated USING (owner_id = auth.uid() OR public.is_admin_user());
CREATE POLICY "items_delete_own" ON public.items
  FOR DELETE TO authenticated USING (owner_id = auth.uid());

-- Item Images
CREATE POLICY "item_images_select_all" ON public.item_images
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "item_images_manage_owner" ON public.item_images
  FOR ALL TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.items i WHERE i.id = item_id AND i.owner_id = auth.uid())
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.items i WHERE i.id = item_id AND i.owner_id = auth.uid())
  );

-- Transactions
CREATE POLICY "transactions_select_involved_or_admin" ON public.transactions
  FOR SELECT TO authenticated
  USING (
    borrower_id = auth.uid()
    OR public.is_admin_user()
    OR EXISTS (SELECT 1 FROM public.items i WHERE i.id = item_id AND i.owner_id = auth.uid())
  );

-- Transaction Events
CREATE POLICY "tx_events_select_involved_or_admin" ON public.transaction_events
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.transactions t
      JOIN public.items i ON i.id = t.item_id
      WHERE t.id = transaction_id
        AND (t.borrower_id = auth.uid() OR i.owner_id = auth.uid() OR public.is_admin_user())
    )
  );

-- Reviews
CREATE POLICY "reviews_select_authenticated" ON public.reviews
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "reviews_insert_participant" ON public.reviews
  FOR INSERT TO authenticated WITH CHECK (reviewer_id = auth.uid());

-- Notifications
CREATE POLICY "notifications_select_own" ON public.notifications
  FOR SELECT TO authenticated USING (recipient_id = auth.uid());
CREATE POLICY "notifications_update_own" ON public.notifications
  FOR UPDATE TO authenticated USING (recipient_id = auth.uid());

-- ============================================================================
-- RPC ATOMIK: PENGAJUAN PEMINJAMAN (BR-02, BR-03, BR-04, BR-05)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.create_borrow_request(
  p_item_id bigint,
  p_borrower_id uuid,
  p_start_date date,
  p_end_date date,
  p_purpose text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_item record;
  v_borrower record;
  v_conflict record;
  v_tx_id bigint;
  v_period text;
BEGIN
  SELECT i.*, p.full_name AS owner_name
  INTO v_item
  FROM public.items i
  JOIN public.profiles p ON p.id = i.owner_id
  WHERE i.id = p_item_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Barang tidak ditemukan.');
  END IF;

  IF v_item.owner_id = p_borrower_id THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Anda tidak dapat meminjam barang milik sendiri.');
  END IF;

  IF NOT v_item.is_active OR NOT v_item.is_available THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Barang ini sedang tidak tersedia.');
  END IF;

  IF p_end_date <= p_start_date THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Tanggal kembali harus setelah tanggal pinjam.');
  END IF;

  IF (p_end_date - p_start_date) > 7 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Durasi peminjaman maksimal 7 hari.');
  END IF;

  SELECT t.id, t.start_date, t.end_date
  INTO v_conflict
  FROM public.transactions t
  WHERE t.item_id = p_item_id
    AND t.status IN ('disetujui', 'dipinjam', 'menunggu_konfirmasi')
    AND t.start_date <= p_end_date
    AND t.end_date >= p_start_date
  LIMIT 1;

  IF FOUND THEN
    RETURN jsonb_build_object(
      'ok', false,
      'code', 'conflict',
      'error', format('%s sudah dipinjam pada %s s.d. %s. Pilih tanggal lain.', v_item.title, v_conflict.start_date, v_conflict.end_date)
    );
  END IF;

  INSERT INTO public.transactions (item_id, borrower_id, start_date, end_date, purpose, status)
  VALUES (p_item_id, p_borrower_id, p_start_date, p_end_date, trim(p_purpose), 'diajukan')
  RETURNING id INTO v_tx_id;

  INSERT INTO public.transaction_events (transaction_id, status, actor_id)
  VALUES (v_tx_id, 'diajukan', p_borrower_id);

  SELECT COALESCE(NULLIF(full_name, ''), username) AS display_name
  INTO v_borrower
  FROM public.profiles
  WHERE id = p_borrower_id;

  v_period := to_char(p_start_date, 'DD Mon YYYY') || ' – ' || to_char(p_end_date, 'DD Mon YYYY');

  INSERT INTO public.notifications (recipient_id, message, url)
  VALUES (
    v_item.owner_id,
    left(format('%s mengajukan peminjaman %s (%s).', v_borrower.display_name, v_item.title, v_period), 255),
    format('/transaksi/%s', v_tx_id)
  );

  RETURN jsonb_build_object('ok', true, 'transaction_id', v_tx_id);
END;
$$;

-- ============================================================================
-- RPC ATOMIK: STATE MACHINE TRANSAKSI (SELECT ... FOR UPDATE)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.apply_transaction_action(
  p_tx_id bigint,
  p_actor_id uuid,
  p_action text,
  p_note text DEFAULT ''
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_tx record;
  v_role text;
  v_new_status text;
  v_actor_name text;
  v_recipient uuid;
  v_msg text;
  v_note text := left(trim(COALESCE(p_note, '')), 255);
  v_conflict_id bigint;
BEGIN
  SELECT t.*, i.owner_id, i.title AS item_title
  INTO v_tx
  FROM public.transactions t
  JOIN public.items i ON i.id = t.item_id
  WHERE t.id = p_tx_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Transaksi tidak ditemukan.');
  END IF;

  IF v_tx.owner_id = p_actor_id THEN
    v_role := 'pemilik';
  ELSIF v_tx.borrower_id = p_actor_id THEN
    v_role := 'peminjam';
  ELSE
    RETURN jsonb_build_object('ok', false, 'error', 'Transaksi tidak ditemukan.');
  END IF;

  v_new_status := CASE
    WHEN p_action = 'setujui' AND v_tx.status = 'diajukan' AND v_role = 'pemilik' THEN 'disetujui'
    WHEN p_action = 'tolak' AND v_tx.status = 'diajukan' AND v_role = 'pemilik' THEN 'ditolak'
    WHEN p_action = 'batalkan' AND v_tx.status = 'diajukan' AND v_role = 'peminjam' THEN 'dibatalkan'
    WHEN p_action = 'batalkan' AND v_tx.status = 'disetujui' AND v_role IN ('pemilik', 'peminjam') THEN 'dibatalkan'
    WHEN p_action = 'serah_terima' AND v_tx.status = 'disetujui' AND v_role IN ('pemilik', 'peminjam') THEN 'dipinjam'
    WHEN p_action = 'tandai_kembali' AND v_tx.status = 'dipinjam' AND v_role = 'peminjam' THEN 'menunggu_konfirmasi'
    WHEN p_action = 'konfirmasi_kembali' AND v_tx.status = 'menunggu_konfirmasi' AND v_role = 'pemilik' THEN 'selesai'
    ELSE NULL
  END;

  IF v_new_status IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Aksi ini tidak tersedia untuk status atau peran Anda.');
  END IF;

  IF p_action = 'setujui' THEN
    SELECT id INTO v_conflict_id
    FROM public.transactions
    WHERE item_id = v_tx.item_id
      AND id <> v_tx.id
      AND status IN ('disetujui', 'dipinjam', 'menunggu_konfirmasi')
      AND start_date <= v_tx.end_date
      AND end_date >= v_tx.start_date
    LIMIT 1;

    IF FOUND THEN
      RETURN jsonb_build_object('ok', false, 'error', 'Jadwal sudah terisi permintaan lain yang disetujui lebih dulu.');
    END IF;
  END IF;

  UPDATE public.transactions
  SET status = v_new_status,
      returned_at = CASE WHEN v_new_status = 'selesai' THEN current_date ELSE returned_at END,
      decision_note = CASE WHEN v_note <> '' AND v_new_status IN ('ditolak', 'dibatalkan') THEN v_note ELSE decision_note END
  WHERE id = v_tx.id;

  INSERT INTO public.transaction_events (transaction_id, status, actor_id, note)
  VALUES (v_tx.id, v_new_status, p_actor_id, v_note);

  SELECT COALESCE(NULLIF(full_name, ''), username) INTO v_actor_name
  FROM public.profiles WHERE id = p_actor_id;

  v_recipient := CASE WHEN p_actor_id = v_tx.owner_id THEN v_tx.borrower_id ELSE v_tx.owner_id END;

  v_msg := CASE p_action
    WHEN 'setujui' THEN format('Permintaan Anda untuk %s disetujui oleh %s.', v_tx.item_title, v_actor_name)
    WHEN 'tolak' THEN format('Permintaan Anda untuk %s ditolak oleh %s.', v_tx.item_title, v_actor_name)
    WHEN 'batalkan' THEN format('%s membatalkan peminjaman %s.', v_actor_name, v_tx.item_title)
    WHEN 'serah_terima' THEN format('%s mengonfirmasi serah-terima %s. Status menjadi Dipinjam.', v_actor_name, v_tx.item_title)
    WHEN 'tandai_kembali' THEN format('%s menandai %s sudah dikembalikan. Mohon konfirmasi penerimaan.', v_actor_name, v_tx.item_title)
    WHEN 'konfirmasi_kembali' THEN format('Pengembalian %s dikonfirmasi. Transaksi selesai, Anda dapat memberi ulasan.', v_tx.item_title)
  END;

  INSERT INTO public.notifications (recipient_id, message, url)
  VALUES (v_recipient, left(v_msg, 255), format('/transaksi/%s', v_tx.id));

  RETURN jsonb_build_object('ok', true, 'new_status', v_new_status);
END;
$$;

-- ============================================================================
-- RPC: KEDALUWARSA PENGAJUAN > 2 HARI (BR-06)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.expire_stale_requests(p_days int DEFAULT 2)
RETURNS int
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_tx record;
  v_count int := 0;
  v_note text := 'Kedaluwarsa: tidak diproses pemilik dalam 2 hari.';
BEGIN
  FOR v_tx IN
    SELECT t.id, t.borrower_id, i.owner_id, i.title AS item_title,
           COALESCE(NULLIF(p.full_name, ''), p.username) AS borrower_name
    FROM public.transactions t
    JOIN public.items i ON i.id = t.item_id
    JOIN public.profiles p ON p.id = t.borrower_id
    WHERE t.status = 'diajukan'
      AND t.created_at < now() - make_interval(days => p_days)
    FOR UPDATE OF t SKIP LOCKED
  LOOP
    UPDATE public.transactions
    SET status = 'dibatalkan', decision_note = v_note
    WHERE id = v_tx.id;

    INSERT INTO public.transaction_events (transaction_id, status, note)
    VALUES (v_tx.id, 'dibatalkan', v_note);

    INSERT INTO public.notifications (recipient_id, message, url)
    VALUES
      (v_tx.borrower_id, left(format('Pengajuan %s dibatalkan otomatis karena tidak diproses pemilik dalam 2 hari.', v_tx.item_title), 255), format('/transaksi/%s', v_tx.id)),
      (v_tx.owner_id, left(format('Permintaan %s untuk %s kedaluwarsa karena tidak diproses.', v_tx.borrower_name, v_tx.item_title), 255), format('/transaksi/%s', v_tx.id));

    v_count := v_count + 1;
  END LOOP;

  RETURN v_count;
END;
$$;

-- ============================================================================
-- STORAGE BUCKET UNTUK FOTO BARANG
-- ============================================================================
INSERT INTO storage.buckets (id, name, public)
VALUES ('item-images', 'item-images', true)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "item_images_public_read" ON storage.objects
  FOR SELECT USING (bucket_id = 'item-images');

CREATE POLICY "item_images_auth_insert" ON storage.objects
  FOR INSERT TO authenticated WITH CHECK (bucket_id = 'item-images');

CREATE POLICY "item_images_auth_delete" ON storage.objects
  FOR DELETE TO authenticated USING (bucket_id = 'item-images');
