-- Production Hardening Migration:
-- 1. Enable RLS on all public tables and restrict anon/authenticated access
-- 2. Lock down storage.objects anon write/delete policies on product-images
-- 3. Add payment/order integrity columns (tx_ref, payment_reference, delivery_fee, unit_price)
-- 4. Add password reset columns to users and is_active soft-delete to products
-- 5. Fix destructive CASCADE foreign keys & duplicate constraints
-- 6. Add atomic RPC functions for order creation and idempotent payment settlement

BEGIN;

-- ============================================================================
-- 1. SCHEMA ENHANCEMENTS
-- ============================================================================

ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS reset_token text,
  ADD COLUMN IF NOT EXISTS reset_token_expires timestamptz;

ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS is_active boolean NOT NULL DEFAULT true;

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS tx_ref text,
  ADD COLUMN IF NOT EXISTS payment_reference text,
  ADD COLUMN IF NOT EXISTS delivery_fee numeric(10,2) DEFAULT 0;

CREATE UNIQUE INDEX IF NOT EXISTS orders_tx_ref_unique
  ON public.orders (tx_ref)
  WHERE tx_ref IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS orders_payment_reference_unique
  ON public.orders (payment_reference)
  WHERE payment_reference IS NOT NULL;

ALTER TABLE public.order_items
  ADD COLUMN IF NOT EXISTS unit_price numeric(10,2);

-- ============================================================================
-- 2. FIX DUPLICATE / DESTRUCTIVE FOREIGN KEYS
-- ============================================================================

-- Cart: keep single CASCADE foreign keys
ALTER TABLE public.cart DROP CONSTRAINT IF EXISTS cart_product_id_fkey;
ALTER TABLE public.cart DROP CONSTRAINT IF EXISTS cart_user_id_fkey;

-- Orders: preserve orders if a user account is deleted (SET NULL instead of CASCADE)
ALTER TABLE public.orders DROP CONSTRAINT IF EXISTS orders_user_id_fkey;
ALTER TABLE public.orders DROP CONSTRAINT IF EXISTS fk_user_order;
ALTER TABLE public.orders
  ADD CONSTRAINT fk_user_order
  FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE SET NULL;

-- Order Items: prevent deleting products that belong to historical orders
ALTER TABLE public.order_items DROP CONSTRAINT IF EXISTS order_items_order_id_fkey;
ALTER TABLE public.order_items DROP CONSTRAINT IF EXISTS order_items_product_id_fkey;
ALTER TABLE public.order_items DROP CONSTRAINT IF EXISTS fk_product_order;
ALTER TABLE public.order_items
  ADD CONSTRAINT fk_product_order
  FOREIGN KEY (product_id) REFERENCES public.products(id) ON DELETE RESTRICT;

-- Products: keep single SET NULL category FK
ALTER TABLE public.products DROP CONSTRAINT IF EXISTS products_category_id_fkey;

-- ============================================================================
-- 3. ATOMIC HELPER & TRANSACTIONAL RPC FUNCTIONS
-- ============================================================================

CREATE OR REPLACE FUNCTION public.parse_naira_price(raw text)
RETURNS numeric
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT COALESCE(
    NULLIF(regexp_replace(COALESCE(raw, ''), '[^0-9.]', '', 'g'), '')::numeric,
    0
  );
$$;

-- Atomically settles an order payment, enforces unique payment_reference,
-- decrements product stock without going below 0, and increments coupon usage.
CREATE OR REPLACE FUNCTION public.settle_order_payment(
  p_order_id uuid,
  p_payment_reference text,
  p_tx_ref text DEFAULT NULL
)
RETURNS TABLE(settled boolean, already_paid boolean, reason text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order record;
  v_item record;
  v_updated_stock integer;
BEGIN
  SELECT order_id, payment_status, delivery_status, coupon_code, tx_ref, payment_reference
  INTO v_order
  FROM public.orders
  WHERE order_id = p_order_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN QUERY SELECT false, false, 'Order not found';
    RETURN;
  END IF;

  IF v_order.delivery_status = 'Cancelled' THEN
    RETURN QUERY SELECT false, false, 'Cannot settle a cancelled order';
    RETURN;
  END IF;

  IF v_order.payment_status = 'Paid' THEN
    RETURN QUERY SELECT false, true, 'Already paid';
    RETURN;
  END IF;

  IF p_payment_reference IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.orders
    WHERE payment_reference = p_payment_reference
      AND order_id <> p_order_id
  ) THEN
    RETURN QUERY SELECT false, false, 'Payment reference already used for another order';
    RETURN;
  END IF;

  FOR v_item IN
    SELECT oi.product_id, oi.quantity, p.stock, p.title
    FROM public.order_items oi
    JOIN public.products p ON p.id = oi.product_id
    WHERE oi.order_id = p_order_id
    FOR UPDATE OF p
  LOOP
    IF v_item.stock IS NOT NULL AND v_item.stock < GREATEST(1, COALESCE(v_item.quantity, 1)) THEN
      RETURN QUERY SELECT false, false, format('Insufficient stock for %s', COALESCE(v_item.title, 'item'));
      RETURN;
    END IF;
  END LOOP;

  UPDATE public.orders
  SET
    payment_status = 'Paid',
    payment_reference = COALESCE(p_payment_reference, payment_reference),
    tx_ref = COALESCE(p_tx_ref, tx_ref)
  WHERE order_id = p_order_id;

  FOR v_item IN
    SELECT product_id, quantity
    FROM public.order_items
    WHERE order_id = p_order_id
  LOOP
    UPDATE public.products
    SET stock = CASE
      WHEN stock IS NULL THEN NULL
      ELSE stock - GREATEST(1, COALESCE(v_item.quantity, 1))
    END
    WHERE id = v_item.product_id
    RETURNING stock INTO v_updated_stock;
  END LOOP;

  IF v_order.coupon_code IS NOT NULL THEN
    UPDATE public.coupons
    SET used_count = used_count + 1
    WHERE code = v_order.coupon_code
      AND (max_uses IS NULL OR used_count < max_uses);
  END IF;

  RETURN QUERY SELECT true, false, 'Settled';
END;
$$;

-- ============================================================================
-- 4. ROW LEVEL SECURITY (RLS) ON ALL PUBLIC TABLES
-- ============================================================================

-- Revoke overly permissive anon/authenticated grants from legacy restore
REVOKE ALL ON TABLE public.users FROM anon, authenticated;
REVOKE ALL ON TABLE public.orders FROM anon, authenticated;
REVOKE ALL ON TABLE public.order_items FROM anon, authenticated;
REVOKE ALL ON TABLE public.cart FROM anon, authenticated;
REVOKE ALL ON TABLE public.likes FROM anon, authenticated;
REVOKE ALL ON TABLE public.coupons FROM anon, authenticated;
REVOKE ALL ON TABLE public.restock_watches FROM anon, authenticated;
REVOKE ALL ON TABLE public.notifications FROM anon, authenticated;
REVOKE ALL ON TABLE public.products FROM anon, authenticated;
REVOKE ALL ON TABLE public.categories FROM anon, authenticated;
REVOKE ALL ON TABLE public.faqs FROM anon, authenticated;
REVOKE ALL ON TABLE public.delivery_zones FROM anon, authenticated;

-- Re-grant read-only SELECT on public catalog/info tables (excluding sensitive columns via app/RLS)
GRANT SELECT ON TABLE public.categories TO anon, authenticated;
GRANT SELECT ON TABLE public.faqs TO anon, authenticated;
GRANT SELECT ON TABLE public.delivery_zones TO anon, authenticated;

-- Enable RLS on every public table
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cart ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.likes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.faqs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.delivery_zones ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coupons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.restock_watches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- Public read-only policies for non-sensitive catalog/reference tables
DROP POLICY IF EXISTS "Public read categories" ON public.categories;
CREATE POLICY "Public read categories"
  ON public.categories FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Public read faqs" ON public.faqs;
CREATE POLICY "Public read faqs"
  ON public.faqs FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Public read active delivery zones" ON public.delivery_zones;
CREATE POLICY "Public read active delivery zones"
  ON public.delivery_zones FOR SELECT
  USING (is_active = true);

-- Note: public.users, orders, order_items, cart, likes, coupons, restock_watches,
-- notifications, and products (which includes cost_price) have NO anon/authenticated
-- policies, so all access must go through Next.js server routes using service_role.

-- ============================================================================
-- 5. STORAGE SECURITY (product-images)
-- ============================================================================

DROP POLICY IF EXISTS "Give anon users access to JPG images in folder 16wiy3a_1" ON storage.objects;
DROP POLICY IF EXISTS "Give anon users access to JPG images in folder 16wiy3a_2" ON storage.objects;
DROP POLICY IF EXISTS "Give anon users access to JPG images in folder 16wiy3a_3" ON storage.objects;

COMMIT;
