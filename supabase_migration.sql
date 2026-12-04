-- Run this in your Supabase SQL Editor to enable Featured/Trending flags,
-- Order Delivery Tracking, and persistent User Likes/Wishlist.

-- 1. Products: Featured, Trending, and Description
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS description TEXT,
  ADD COLUMN IF NOT EXISTS is_featured BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS is_trending BOOLEAN DEFAULT false;

-- 2. Orders: Delivery status & tracking number
ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS delivery_status VARCHAR(30) DEFAULT 'Pending',
  ADD COLUMN IF NOT EXISTS tracking_number VARCHAR(100);

-- 3. Likes / Wishlist table
CREATE TABLE IF NOT EXISTS public.likes (
  id SERIAL PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(user_id, product_id)
);

-- Dynamic FAQs managed by admin
CREATE TABLE IF NOT EXISTS public.faqs (
  id SERIAL PRIMARY KEY,
  category TEXT NOT NULL DEFAULT 'General',
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Dynamic delivery zones managed by admin (Abuja LGAs/areas, states, international)
CREATE TABLE IF NOT EXISTS public.delivery_zones (
  id SERIAL PRIMARY KEY,
  zone_type TEXT NOT NULL DEFAULT 'abuja_area',
  name TEXT NOT NULL,
  fee INTEGER NOT NULL DEFAULT 2500,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
