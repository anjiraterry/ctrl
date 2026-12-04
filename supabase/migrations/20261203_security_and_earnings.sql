-- Security & Earnings Migration:
-- 1. Add email_verified and verification_token to public.users
-- 2. Add cost_price to public.products (admin-only, never exposed publicly)

BEGIN;

ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS email_verified boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS verification_token text;

-- Existing users before this migration remain verified
UPDATE public.users
SET email_verified = true
WHERE email_verified = false AND verification_token IS NULL;

ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS cost_price text;

COMMIT;
