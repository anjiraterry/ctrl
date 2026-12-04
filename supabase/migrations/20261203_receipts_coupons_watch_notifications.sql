-- Unique identity constraints, coupons, restock watches, and notifications

BEGIN;

-- Clear duplicate phone_numbers on newer duplicate rows so unique index can be created
UPDATE public.users u
SET phone_number = NULL
WHERE phone_number IS NOT NULL
  AND phone_number <> ''
  AND EXISTS (
    SELECT 1 FROM public.users u2
    WHERE u2.phone_number = u.phone_number
      AND (u2.created_at < u.created_at OR (u2.created_at = u.created_at AND u2.id < u.id))
  );

-- Enforce unique non-empty phone_number at DB level
CREATE UNIQUE INDEX IF NOT EXISTS users_phone_unique
  ON public.users (phone_number)
  WHERE phone_number IS NOT NULL AND phone_number <> '';

-- Coupons table
CREATE TABLE IF NOT EXISTS public.coupons (
  id uuid DEFAULT extensions.uuid_generate_v4() PRIMARY KEY,
  code text UNIQUE NOT NULL,
  discount_percent integer NOT NULL CHECK (discount_percent >= 1 AND discount_percent <= 100),
  active boolean NOT NULL DEFAULT true,
  max_uses integer,
  used_count integer NOT NULL DEFAULT 0,
  expires_at timestamp without time zone,
  created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);

-- Add coupon tracking to orders
ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS coupon_code text,
  ADD COLUMN IF NOT EXISTS discount_amount numeric(10,2) DEFAULT 0;

-- Restock watches table
CREATE TABLE IF NOT EXISTS public.restock_watches (
  id uuid DEFAULT extensions.uuid_generate_v4() PRIMARY KEY,
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  user_id uuid REFERENCES public.users(id) ON DELETE CASCADE,
  email text NOT NULL,
  notified boolean NOT NULL DEFAULT false,
  created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (product_id, email)
);

-- In-app notifications table
CREATE TABLE IF NOT EXISTS public.notifications (
  id uuid DEFAULT extensions.uuid_generate_v4() PRIMARY KEY,
  user_id uuid REFERENCES public.users(id) ON DELETE CASCADE,
  email text,
  title text NOT NULL,
  message text NOT NULL,
  link text,
  is_read boolean NOT NULL DEFAULT false,
  created_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);

COMMIT;
