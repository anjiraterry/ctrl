-- Final Audit Hardening Migration:
-- 1. Widen users.phone_number and cart.img/title from restrictive varchar limits to text
-- 2. Add verification_token_expires to public.users
-- 3. Add atomic restore_order_stock RPC for safe admin order cancellation/refunds
-- 4. Add performance indexes for orders, order_items, notifications, and products

BEGIN;

-- 1. Widen restrictive varchar columns
ALTER TABLE public.users
  ALTER COLUMN phone_number TYPE text,
  ADD COLUMN IF NOT EXISTS verification_token_expires timestamptz;

ALTER TABLE public.cart
  ALTER COLUMN img TYPE text,
  ALTER COLUMN title TYPE text;

-- 2. Atomic stock restoration RPC for paid order cancellation/refunds
CREATE OR REPLACE FUNCTION public.restore_order_stock(p_order_id uuid)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_item record;
  v_restored integer := 0;
BEGIN
  FOR v_item IN
    SELECT oi.product_id, oi.quantity, oi.is_preorder
    FROM public.order_items oi
    JOIN public.products p ON p.id = oi.product_id
    WHERE oi.order_id = p_order_id
    FOR UPDATE OF p
  LOOP
    IF NOT COALESCE(v_item.is_preorder, false) THEN
      UPDATE public.products
      SET stock = CASE
        WHEN stock IS NULL THEN NULL
        ELSE stock + GREATEST(1, COALESCE(v_item.quantity, 1))
      END
      WHERE id = v_item.product_id;
      v_restored := v_restored + 1;
    END IF;
  END LOOP;

  RETURN v_restored;
END;
$$;

REVOKE ALL ON FUNCTION public.restore_order_stock(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.restore_order_stock(uuid) TO service_role;

-- 3. Performance indexes on high-traffic lookups
CREATE INDEX IF NOT EXISTS orders_user_id_date_idx
  ON public.orders (user_id, order_date DESC)
  WHERE user_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS orders_customer_email_idx
  ON public.orders (customer_email)
  WHERE customer_email IS NOT NULL;

CREATE INDEX IF NOT EXISTS order_items_order_id_idx
  ON public.order_items (order_id);

CREATE INDEX IF NOT EXISTS notifications_user_id_created_idx
  ON public.notifications (user_id, created_at DESC)
  WHERE user_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS products_category_active_idx
  ON public.products (category_id, is_active);

COMMIT;
