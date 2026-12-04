-- P1/P2 Production Lockdown Migration:
-- 1. Add clear_cart_on_settle flag on orders so webhook settlement also clears DB cart
-- 2. Add defensive CHECK constraints and lookup indexes
-- 3. Harden parse_naira_price search_path
-- 4. Harden settle_order_payment against Refunded / Paid_Oversold replay + clear cart
-- 5. Add atomic admin_update_order RPC to prevent stock double-restore / transition races
-- 6. Prune stale rate_limits rows inside expire_stale_pending_orders

BEGIN;

-- ============================================================================
-- 1. SCHEMA & CONSTRAINTS
-- ============================================================================

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS clear_cart_on_settle boolean NOT NULL DEFAULT false;

-- Normalize any legacy negative or invalid values safely before adding constraints
UPDATE public.products SET stock = 0 WHERE stock IS NOT NULL AND stock < 0;
UPDATE public.order_items SET quantity = 1 WHERE quantity IS NULL OR quantity < 1;
UPDATE public.orders SET total_amount = 0 WHERE total_amount IS NULL OR total_amount < 0;
UPDATE public.delivery_zones SET fee = 0 WHERE fee < 0;

ALTER TABLE public.products DROP CONSTRAINT IF EXISTS products_stock_nonnegative;
ALTER TABLE public.products
  ADD CONSTRAINT products_stock_nonnegative
  CHECK (stock IS NULL OR stock >= 0);

ALTER TABLE public.order_items DROP CONSTRAINT IF EXISTS order_items_quantity_positive;
ALTER TABLE public.order_items
  ADD CONSTRAINT order_items_quantity_positive
  CHECK (quantity > 0);

ALTER TABLE public.orders DROP CONSTRAINT IF EXISTS orders_total_amount_nonnegative;
ALTER TABLE public.orders
  ADD CONSTRAINT orders_total_amount_nonnegative
  CHECK (total_amount >= 0);

ALTER TABLE public.delivery_zones DROP CONSTRAINT IF EXISTS delivery_zones_fee_nonnegative;
ALTER TABLE public.delivery_zones
  ADD CONSTRAINT delivery_zones_fee_nonnegative
  CHECK (fee >= 0);

ALTER TABLE public.orders DROP CONSTRAINT IF EXISTS orders_payment_status_check;
ALTER TABLE public.orders
  ADD CONSTRAINT orders_payment_status_check
  CHECK (payment_status IN ('Pending', 'Paid', 'Paid_Oversold', 'Failed', 'Refunded'));

ALTER TABLE public.orders DROP CONSTRAINT IF EXISTS orders_delivery_status_check;
ALTER TABLE public.orders
  ADD CONSTRAINT orders_delivery_status_check
  CHECK (delivery_status IS NULL OR delivery_status IN ('Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled'));

-- ============================================================================
-- 2. MISSING LOOKUP INDEXES
-- ============================================================================

CREATE INDEX IF NOT EXISTS users_reset_token_idx
  ON public.users (reset_token)
  WHERE reset_token IS NOT NULL;

CREATE INDEX IF NOT EXISTS users_verification_token_idx
  ON public.users (verification_token)
  WHERE verification_token IS NOT NULL;

CREATE INDEX IF NOT EXISTS restock_watches_pending_idx
  ON public.restock_watches (product_id)
  WHERE notified = false;

CREATE INDEX IF NOT EXISTS orders_status_date_idx
  ON public.orders (payment_status, delivery_status, order_date);

-- ============================================================================
-- 3. HARDEN parse_naira_price SEARCH_PATH
-- ============================================================================

CREATE OR REPLACE FUNCTION public.parse_naira_price(raw text)
RETURNS numeric
LANGUAGE sql
IMMUTABLE
SET search_path = public
AS $$
  SELECT COALESCE(
    NULLIF(regexp_replace(COALESCE(raw, ''), '[^0-9.]', '', 'g'), '')::numeric,
    0
  );
$$;

REVOKE ALL ON FUNCTION public.parse_naira_price(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.parse_naira_price(text) TO service_role;

-- ============================================================================
-- 4. HARDEN settle_order_payment (NO REPLAY ON REFUNDED/PAID_OVERSOLD + CART CLEAR)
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
  SELECT order_id, user_id, payment_status, delivery_status, coupon_code, tx_ref, payment_reference, clear_cart_on_settle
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

  IF v_order.payment_status IN ('Refunded', 'Paid_Oversold') THEN
    RETURN QUERY SELECT false, false, format('Order is %s and cannot be settled', v_order.payment_status);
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

  IF COALESCE(v_order.clear_cart_on_settle, false) AND v_order.user_id IS NOT NULL THEN
    DELETE FROM public.cart WHERE user_id = v_order.user_id;
  END IF;

  RETURN QUERY SELECT true, false, 'Settled';
END;
$$;

REVOKE ALL ON FUNCTION public.settle_order_payment(uuid, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.settle_order_payment(uuid, text, text) TO service_role;

-- ============================================================================
-- 5. ATOMIC admin_update_order RPC (NO RACE / DOUBLE-RESTORE / INCONSISTENT TRANSITIONS)
-- ============================================================================

CREATE OR REPLACE FUNCTION public.admin_update_order(
  p_order_id uuid,
  p_payment_status text DEFAULT NULL,
  p_delivery_status text DEFAULT NULL,
  p_tracking_number text DEFAULT NULL,
  p_update_tracking boolean DEFAULT false
)
RETURNS TABLE(
  ok boolean,
  status_code integer,
  reason text,
  previous_payment_status text,
  previous_delivery_status text,
  updated_order jsonb
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order public.orders%ROWTYPE;
  v_next_payment text;
  v_next_delivery text;
  v_was_active_paid boolean;
  v_will_be_active_paid boolean;
  v_item record;
  v_coupon record;
  v_result_row public.orders%ROWTYPE;
BEGIN
  SELECT *
  INTO v_order
  FROM public.orders
  WHERE order_id = p_order_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN QUERY SELECT false, 404, 'Order not found', NULL::text, NULL::text, NULL::jsonb;
    RETURN;
  END IF;

  v_next_payment := COALESCE(p_payment_status, v_order.payment_status);
  v_next_delivery := COALESCE(p_delivery_status, v_order.delivery_status);

  IF v_next_payment NOT IN ('Pending', 'Paid', 'Paid_Oversold', 'Failed', 'Refunded') THEN
    RETURN QUERY SELECT false, 400, 'Invalid payment_status', v_order.payment_status, v_order.delivery_status, NULL::jsonb;
    RETURN;
  END IF;

  IF v_next_delivery IS NOT NULL AND v_next_delivery NOT IN ('Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled') THEN
    RETURN QUERY SELECT false, 400, 'Invalid delivery_status', v_order.payment_status, v_order.delivery_status, NULL::jsonb;
    RETURN;
  END IF;

  IF v_order.payment_status IN ('Refunded', 'Paid_Oversold') AND p_payment_status = 'Paid' THEN
    RETURN QUERY SELECT false, 409, format('Cannot transition a %s order back to Paid', v_order.payment_status), v_order.payment_status, v_order.delivery_status, NULL::jsonb;
    RETURN;
  END IF;

  IF v_order.payment_status <> 'Paid' AND v_next_payment = 'Paid' AND COALESCE(v_next_delivery, 'Pending') = 'Cancelled' THEN
    RETURN QUERY SELECT false, 409, 'Cannot mark a cancelled order as Paid', v_order.payment_status, v_order.delivery_status, NULL::jsonb;
    RETURN;
  END IF;

  v_was_active_paid := (v_order.payment_status = 'Paid' AND COALESCE(v_order.delivery_status, 'Pending') <> 'Cancelled');
  v_will_be_active_paid := (v_next_payment = 'Paid' AND COALESCE(v_next_delivery, 'Pending') <> 'Cancelled');

  -- Transitioning INTO active Paid state: verify & deduct stock (and coupon if newly paid)
  IF NOT v_was_active_paid AND v_will_be_active_paid THEN
    IF v_order.payment_status <> 'Paid' AND v_order.coupon_code IS NOT NULL THEN
      SELECT id, active, max_uses, used_count, expires_at
      INTO v_coupon
      FROM public.coupons
      WHERE code = v_order.coupon_code
      FOR UPDATE;

      IF NOT FOUND
         OR NOT v_coupon.active
         OR (v_coupon.expires_at IS NOT NULL AND v_coupon.expires_at < NOW())
         OR (v_coupon.max_uses IS NOT NULL AND v_coupon.used_count >= v_coupon.max_uses) THEN
        RETURN QUERY SELECT false, 409, 'Coupon is no longer valid or has reached its usage limit', v_order.payment_status, v_order.delivery_status, NULL::jsonb;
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
        RETURN QUERY SELECT false, 409, format('Insufficient stock for %s', COALESCE(v_item.title, 'item')), v_order.payment_status, v_order.delivery_status, NULL::jsonb;
        RETURN;
      END IF;
    END LOOP;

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

    IF v_order.payment_status <> 'Paid' AND v_order.coupon_code IS NOT NULL THEN
      UPDATE public.coupons
      SET used_count = used_count + 1
      WHERE id = v_coupon.id;
    END IF;
  END IF;

  -- Transitioning OUT of active Paid state (cancelled or refunded): atomically restore non-preorder stock
  IF v_was_active_paid AND NOT v_will_be_active_paid THEN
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
      END IF;
    END LOOP;
  END IF;

  UPDATE public.orders
  SET
    payment_status = v_next_payment,
    delivery_status = v_next_delivery,
    payment_reference = CASE
      WHEN v_order.payment_status <> 'Paid' AND v_next_payment = 'Paid' AND payment_reference IS NULL
        THEN format('ADMIN_%s_%s', p_order_id, (EXTRACT(EPOCH FROM clock_timestamp()) * 1000)::bigint)
      ELSE payment_reference
    END,
    tracking_number = CASE
      WHEN p_update_tracking THEN p_tracking_number
      ELSE tracking_number
    END
  WHERE order_id = p_order_id
  RETURNING * INTO v_result_row;

  RETURN QUERY SELECT
    true,
    200,
    'Updated',
    v_order.payment_status::text,
    v_order.delivery_status::text,
    to_jsonb(v_result_row);
END;
$$;

REVOKE ALL ON FUNCTION public.admin_update_order(uuid, text, text, text, boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_update_order(uuid, text, text, text, boolean) TO service_role;

-- ============================================================================
-- 6. PRUNE EXPIRED rate_limits IN expire_stale_pending_orders
-- ============================================================================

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

  DELETE FROM public.rate_limits
  WHERE updated_at < NOW() - interval '1 day';

  RETURN COALESCE(v_expired_count, 0);
END;
$$;

REVOKE ALL ON FUNCTION public.expire_stale_pending_orders(integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.expire_stale_pending_orders(integer) TO service_role;

COMMIT;
