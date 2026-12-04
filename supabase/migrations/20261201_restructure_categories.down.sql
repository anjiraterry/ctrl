-- Rollback Migration: Revert nested category hierarchy
-- Safe & non-destructive: preserves all existing products.

BEGIN;

-- Clear parent links on existing subcategories
UPDATE public.categories
SET parent_id = NULL, sort_order = 0
WHERE lower(name) IN ('grillz', 'rings', 'shades', 'chains', 'earrings');

-- Remove newly added empty top-level/subcategories only if no products reference them
DELETE FROM public.categories c
WHERE c.slug IN ('jewelry', 'clothes', 'decor', 'accessories', 'essentials', 'artifacts', 'chains', 'earrings')
  AND NOT EXISTS (
    SELECT 1 FROM public.products p WHERE p.category_id = c.id
  );

DROP INDEX IF EXISTS public.categories_slug_key;

ALTER TABLE public.categories
  DROP COLUMN IF EXISTS sort_order,
  DROP COLUMN IF EXISTS parent_id,
  DROP COLUMN IF EXISTS slug;

COMMIT;
