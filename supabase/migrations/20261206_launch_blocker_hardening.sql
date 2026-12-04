-- Stage 1 Launch Blocker Hardening Migration:
-- 1. Revoke PUBLIC/anon/authenticated EXECUTE on SECURITY DEFINER and helper functions
-- 2. Deduplicate cart rows and enforce unique (user_id, product_id)
-- 3. Enforce atomic coupon max_uses check inside settle_order_payment

BEGIN;

-- ============================================================================
-- 1. LOCK DOWN RPC FUNCTION PERMISSIONS
-- ============================================================================

REVOKE ALL ON FUNCTION public.settle_order_payment(uuid, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.settle_order_payment(uuid, text, text) TO service_role;

REVOKE ALL ON FUNCTION public.parse_naira_price(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.parse_naira_price(text) TO service_role;

-- ============================================================================
-- 2. DEDUPLICATE CART & ENFORCE UNIQUE (user_id, product_id)
-- ============================================================================

-- Merge duplicate (user_id, product_id) rows into the earliest row before indexing
WITH ranked AS (
  SELECT
    id,
    user_id,
    product_id,
    SUM(quantity) OVER (PARTITION BY user_id, product_id) AS total_qty,
    ROW_NUMBER() OVER (PARTITION BY user_id, product_id ORDER BY id ASC) AS rn
  FROM public.cart
  WHERE user_id IS NOT NULL AND product_id IS NOT NULL
)
UPDATE public.cart c
SET quantity = LEAST(99, GREATEST(1, r.total_qty))
FROM ranked r
WHERE c.id = r.id
  AND r.rn = 1
  AND c.quantity <> LEAST(99, GREATEST(1, r.total_qty));

WITH ranked AS (
  SELECT
    id,
    ROW_NUMBER() OVER (PARTITION BY user_id, product_id ORDER BY id ASC) AS rn
  FROM public.cart
  WHERE user_id IS NOT NULL AND product_id IS NOT NULL
)
DELETE FROM public.cart c
USING ranked r
WHERE c.id = r.id
  AND r.rn > 1;

CREATE UNIQUE INDEX IF NOT EXISTS cart_user_product_unique
  ON public.cart (user_id, product_id)
  WHERE user_id IS NOT NULL AND product_id IS NOT NULL;

-- ============================================================================
-- 3. ATOMIC COUPON ENFORCEMENT IN settle_order_payment
-- ============================================================================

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
  v_coupon record;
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

  IF v_order.coupon_code IS NOT NULL THEN
    SELECT id, active, max_uses, used_count, expires_at
    INTO v_coupon
    FROM public.coupons
    WHERE code = v_order.coupon_code
    FOR UPDATE;

    IF NOT FOUND
       OR NOT v_coupon.active
       OR (v_coupon.expires_at IS NOT NULL AND v_coupon.expires_at < NOW())
       OR (v_coupon.max_uses IS NOT NULL AND v_coupon.used_count >= v_coupon.max_uses) THEN
      RETURN QUERY SELECT false, false, 'Coupon is no longer valid or has reached its usage limit';
      RETURN;
    END IF;
  END IF;

  FOR v_item IN
    SELECT oi.product_id, oi.quantity, oi.is_preorder, p.stock, p.title
    FROM public.order_items oi
    JOIN public.products p ON p.id = oi.product_id
    WHERE oi.order_id = p_order_id
    FOR UPDATE OF p
  LOOP
    IF NOT COALESCE(v_item.is_preorder, false)
       AND v_item.stock IS NOT NULL
       AND v_item.stock < GREATEST(1, COALESCE(v_item.quantity, 1)) THEN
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
    SELECT product_id, quantity, is_preorder
    FROM public.order_items
    WHERE order_id = p_order_id
  LOOP
    UPDATE public.products
    SET stock = CASE
      WHEN stock IS NULL THEN NULL
      WHEN COALESCE(v_item.is_preorder, false) THEN GREATEST(0, stock - GREATEST(1, COALESCE(v_item.quantity, 1)))
      ELSE stock - GREATEST(1, COALESCE(v_item.quantity, 1))
    END
    WHERE id = v_item.product_id;
  END LOOP;

  IF v_order.coupon_code IS NOT NULL THEN
    UPDATE public.coupons
    SET used_count = used_count + 1
    WHERE id = v_coupon.id;
  END IF;

  RETURN QUERY SELECT true, false, 'Settled';
END;
$$;

REVOKE ALL ON FUNCTION public.settle_order_payment(uuid, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.settle_order_payment(uuid, text, text) TO service_role;

COMMIT;
