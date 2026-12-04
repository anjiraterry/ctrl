import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ProductDetailPage from "@/components/pages/ProductDetailPage";
import { PRODUCT_PUBLIC_COLUMNS } from "@/lib/auth";
import { parsePrice } from "@/lib/price";
import { getSupabase } from "@/lib/supabase";
import { Product } from "@/types";

export const dynamic = "force-dynamic";

async function getProduct(id: string): Promise<Product | null> {
  try {
    const supabase = getSupabase();
    const isUuid =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);

    const baseQuery = supabase
      .from("products")
      .select(PRODUCT_PUBLIC_COLUMNS)
      .neq("is_active", false);
    const { data: product, error } = isUuid
      ? await baseQuery.eq("id", id).maybeSingle()
      : await baseQuery.eq("link", id).limit(1).maybeSingle();

    if (error || !product) return null;

    let category = null;
    if (product.category_id) {
      const { data: cat } = await supabase
        .from("categories")
        .select("*")
        .eq("id", product.category_id)
        .maybeSingle();
      if (cat) {
        let parent = null;
        if (cat.parent_id) {
          const { data: parentCat } = await supabase
            .from("categories")
            .select("*")
            .eq("id", cat.parent_id)
            .maybeSingle();
          parent = parentCat ?? null;
        }
        category = { ...cat, parent };
      }
    }

    return { ...(product as Product), category };
  } catch {
    return null;
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const product = await getProduct(id);

  if (!product) {
    return { title: "Product Not Found" };
  }

  const title = product.title.toUpperCase();
  const description =
    product.description ||
    `Shop ${product.title} at PR3SSCTRL — curated fashion, jewelry, and lifestyle pieces.`;
  const image = product.img || "/img/pc2.png";

  return {
    title,
    description,
    alternates: { canonical: `/product/${product.id}` },
    openGraph: {
      title: `${title} | PR3SSCTRL`,
      description,
      images: [{ url: image, alt: product.title }],
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} | PR3SSCTRL`,
      description,
      images: [image],
    },
  };
}

export default async function ProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const product = await getProduct(id);

  if (!product) {
    notFound();
  }

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://pr3ssctrl.com";
  const productSchema = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.title,
    description:
      product.description ||
      `Shop ${product.title} at PR3SSCTRL — curated fashion, jewelry, and lifestyle pieces.`,
    image: product.img?.startsWith("http")
      ? product.img
      : `${siteUrl}${product.img || "/img/pc2.png"}`,
    brand: { "@type": "Brand", name: "PR3SSCTRL" },
    offers: {
      "@type": "Offer",
      priceCurrency: "NGN",
      price: parsePrice(product.price),
      availability:
        product.stock === 0
          ? product.allow_preorder
            ? "https://schema.org/PreOrder"
            : "https://schema.org/OutOfStock"
          : "https://schema.org/InStock",
      url: `${siteUrl}/product/${product.id}`,
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(productSchema).replace(/</g, "\\u003c"),
        }}
      />
      <ProductDetailPage product={product} />
    </>
  );
}
