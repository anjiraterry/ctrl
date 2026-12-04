-- Forward Migration: Restructure categories into a 2-level hierarchy
-- Safe & idempotent: preserves all existing products and category_id links.

BEGIN;

ALTER TABLE public.categories
  ADD COLUMN IF NOT EXISTS slug text,
  ADD COLUMN IF NOT EXISTS parent_id integer REFERENCES public.categories(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS sort_order integer NOT NULL DEFAULT 0;

-- Backfill slug for any existing rows
UPDATE public.categories
SET slug = trim(both '-' from lower(regexp_replace(trim(name), '[^a-zA-Z0-9]+', '-', 'g')))
WHERE slug IS NULL OR slug = '';

CREATE UNIQUE INDEX IF NOT EXISTS categories_slug_key ON public.categories (slug);

-- Upsert the 6 top-level categories
INSERT INTO public.categories (name, slug, parent_id, sort_order)
VALUES
  ('jewelry', 'jewelry', NULL, 1),
  ('clothes', 'clothes', NULL, 2),
  ('decor', 'decor', NULL, 3),
  ('accessories', 'accessories', NULL, 4),
  ('essentials', 'essentials', NULL, 5),
  ('artifacts', 'artifacts', NULL, 6)
ON CONFLICT (name) DO UPDATE
SET
  slug = EXCLUDED.slug,
  parent_id = NULL,
  sort_order = EXCLUDED.sort_order;

-- Move existing Jewelry subcategories under 'jewelry' (keeping their IDs & products intact)
UPDATE public.categories
SET
  parent_id = (SELECT id FROM public.categories WHERE slug = 'jewelry' LIMIT 1),
  slug = 'grillz',
  sort_order = 1
WHERE lower(name) = 'grillz';

UPDATE public.categories
SET
  parent_id = (SELECT id FROM public.categories WHERE slug = 'jewelry' LIMIT 1),
  slug = 'rings',
  sort_order = 2
WHERE lower(name) = 'rings';

-- Ensure additional Jewelry subcategories exist
INSERT INTO public.categories (name, slug, parent_id, sort_order)
SELECT v.name, v.slug, (SELECT id FROM public.categories WHERE slug = 'jewelry' LIMIT 1), v.sort_order
FROM (
  VALUES
    ('chains', 'chains', 3),
    ('earrings', 'earrings', 4)
) AS v(name, slug, sort_order)
ON CONFLICT (name) DO UPDATE
SET
  slug = EXCLUDED.slug,
  parent_id = EXCLUDED.parent_id,
  sort_order = EXCLUDED.sort_order;

-- Move existing 'shades' under 'accessories' (keeping its ID & products intact)
UPDATE public.categories
SET
  parent_id = (SELECT id FROM public.categories WHERE slug = 'accessories' LIMIT 1),
  slug = 'shades',
  sort_order = 1
WHERE lower(name) = 'shades';

-- Sync sequence so future admin inserts do not collide
SELECT pg_catalog.setval(
  pg_get_serial_sequence('public.categories', 'id'),
  COALESCE((SELECT MAX(id) FROM public.categories), 1),
  true
);

COMMIT;
