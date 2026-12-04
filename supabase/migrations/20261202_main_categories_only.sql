-- Consolidate public.categories to the 6 main categories only,
-- preserving each product's subcategory on public.products.subcategory.

BEGIN;

ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS subcategory text;

-- Preserve subcategory name on products currently linked to a child category
UPDATE public.products p
SET subcategory = lower(c.name)
FROM public.categories c
WHERE p.category_id = c.id
  AND c.parent_id IS NOT NULL
  AND (p.subcategory IS NULL OR p.subcategory = '');

-- Reassign products from child categories to their parent main category
UPDATE public.products p
SET category_id = c.parent_id
FROM public.categories c
WHERE p.category_id = c.id
  AND c.parent_id IS NOT NULL;

-- Remove all non-main categories from public.categories
DELETE FROM public.categories
WHERE parent_id IS NOT NULL
   OR lower(name) NOT IN ('jewelry', 'clothes', 'decor', 'accessories', 'essentials', 'artifacts');

-- Sync sequence
SELECT pg_catalog.setval(
  pg_get_serial_sequence('public.categories', 'id'),
  COALESCE((SELECT MAX(id) FROM public.categories), 1),
  true
);

COMMIT;
