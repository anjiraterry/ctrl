import React from "react";
import PixelHeatHero from "@/components/ui/kiln-pixel-heat-hero";
import OurPicksSection from "@/components/sections/OurPicksSection";
import Categories from "@/components/sections/Categories";
import CtrlPortalSection from "@/components/sections/CtrlPortalSection";
import Contact from "@/components/sections/Contact";
import { PRODUCT_PUBLIC_COLUMNS } from "@/lib/auth";
import { getSupabase } from "@/lib/supabase";
import { Product } from "@/types";

export const dynamic = "force-dynamic";

async function getHomeProducts(): Promise<Product[]> {
  try {
    const supabase = getSupabase();
    const { data, error } = await supabase
      .from("products")
      .select(PRODUCT_PUBLIC_COLUMNS)
      .or("is_active.is.null,is_active.eq.true");

    if (!error && data) {
      return data as Product[];
    }

    // Fallback query if optional columns are not migrated yet
    const { data: fallbackData, error: fallbackError } = await supabase
      .from("products")
      .select("id, title, old_price, price, stock, img, category_id, subcategory, link");

    if (fallbackError || !fallbackData) return [];
    return fallbackData as Product[];
  } catch {
    return [];
  }
}

export default async function HomePage() {
  const products = await getHomeProducts();

  return (
    <div className="overflow-x-clip">
      <PixelHeatHero />
      <OurPicksSection products={products} />
      <Categories />
      <CtrlPortalSection />
      <div id="contact">
        <Contact />
      </div>
    </div>
  );
}
