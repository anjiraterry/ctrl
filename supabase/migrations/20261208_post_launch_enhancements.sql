-- Post-Launch Enhancements Migration:
-- 1. Product variants (sizes/colors/fits) and multi-image gallery
-- 2. Selected variant on cart and order_items
-- 3. Stale Pending order expiry RPC (expire_stale_pending_orders)

BEGIN;

ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS variants jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS gallery text[] NOT NULL DEFAULT '{}'::text[];

ALTER TABLE public.cart
  ADD COLUMN IF NOT EXISTS selected_variant text;

DROP INDEX IF EXISTS public.cart_user_product_unique;
CREATE UNIQUE INDEX IF NOT EXISTS cart_user_product_variant_unique
  ON public.cart (user_id, product_id, COALESCE(selected_variant, ''))
  WHERE user_id IS NOT NULL AND product_id IS NOT NULL;

ALTER TABLE public.order_items
  ADD COLUMN IF NOT EXISTS selected_variant text;

CREATE OR REPLACE FUNCTION public.expire_stale_pending_orders(p_hours integer DEFAULT 48)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_expired_count integer;
BEGIN
  WITH updated AS (
    UPDATE public.orders
    SET delivery_status = 'Cancelled'
    WHERE payment_status = 'Pending'
      AND COALESCE(delivery_status, 'Pending') = 'Pending'
      AND order_date < (NOW() AT TIME ZONE 'UTC') - make_interval(hours => GREATEST(1, p_hours))
    RETURNING order_id
  )
  SELECT COUNT(*)::integer INTO v_expired_count FROM updated;

  RETURN COALESCE(v_expired_count, 0);
END;
$$;

REVOKE ALL ON FUNCTION public.expire_stale_pending_orders(integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.expire_stale_pending_orders(integer) TO service_role;

COMMIT;
