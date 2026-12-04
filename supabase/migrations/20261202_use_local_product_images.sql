-- Map legacy Supabase storage URLs to local /img/{grillz,rings,shades}/... assets

BEGIN;

UPDATE public.products
SET img = '/img/' || subcategory || '/' || regexp_replace(img, '^.*/', '')
WHERE img LIKE 'https://zyirjgacesecwvipkfgc.supabase.co/%'
  AND subcategory IN ('grillz', 'rings', 'shades');

UPDATE public.cart c
SET img = p.img
FROM public.products p
WHERE c.product_id = p.id
  AND c.img LIKE 'https://zyirjgacesecwvipkfgc.supabase.co/%';

COMMIT;
