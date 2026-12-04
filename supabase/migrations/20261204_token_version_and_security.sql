-- Security Hardening Follow-up:
-- Add token_version to public.users for JWT session revocation on password reset / password change.

BEGIN;

ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS token_version integer NOT NULL DEFAULT 0;

COMMIT;
