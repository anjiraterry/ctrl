-- Preorder Support for Out-of-Stock Products:
-- 1. Add allow_preorder and preorder_discount_percent to public.products
-- 2. Add is_preorder flag to public.orders and public.order_items
-- 3. Update settle_order_payment RPC to allow preorder items when stock = 0 without going negative

BEGIN;

ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS allow_preorder boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS preorder_discount_percent integer NOT NULL DEFAULT 0;

ALTER TABLE public.products
  DROP CONSTRAINT IF EXISTS products_preorder_discount_check;
ALTER TABLE public.products
  ADD CONSTRAINT products_preorder_discount_check
  CHECK (preorder_discount_percent >= 0 AND preorder_discount_percent <= 90);

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS is_preorder boolean NOT NULL DEFAULT false;

ALTER TABLE public.order_items
  ADD COLUMN IF NOT EXISTS is_preorder boolean NOT NULL DEFAULT false;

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
    WHERE code = v_order.coupon_code
      AND (max_uses IS NULL OR used_count < max_uses);
  END IF;

  RETURN QUERY SELECT true, false, 'Settled';
END;
$$;

COMMIT;
