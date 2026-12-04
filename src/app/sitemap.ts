import type { MetadataRoute } from "next";
import { getSupabase } from "@/lib/supabase";
import { fetchAllCategories } from "@/lib/category-queries";
import { getCategorySlug, getCategoryTree } from "@/lib/categories";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://pr3ssctrl.com";
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${baseUrl}/`, lastModified: now, changeFrequency: "daily", priority: 1 },
    { url: `${baseUrl}/products/all`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${baseUrl}/faq`, lastModified: now, changeFrequency: "monthly", priority: 0.5 },
    { url: `${baseUrl}/shipping`, lastModified: now, changeFrequency: "monthly", priority: 0.4 },
    { url: `${baseUrl}/returns`, lastModified: now, changeFrequency: "monthly", priority: 0.4 },
    { url: `${baseUrl}/privacy`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
    { url: `${baseUrl}/terms`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
  ];

  const dbCategories = await fetchAllCategories();
  const tree = getCategoryTree(dbCategories);

  const categoryRoutes: MetadataRoute.Sitemap = [];
  for (const top of tree) {
    const topSlug = getCategorySlug(top);
    categoryRoutes.push({
      url: `${baseUrl}/${topSlug}`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.85,
    });
    for (const sub of top.children) {
      const subSlug = getCategorySlug(sub);
      categoryRoutes.push({
        url: `${baseUrl}/${topSlug}/${subSlug}`,
        lastModified: now,
        changeFrequency: "weekly",
        priority: 0.8,
      });
    }
  }

  let productRoutes: MetadataRoute.Sitemap = [];
  try {
    const supabase = getSupabase();
    const { data } = await supabase
      .from("products")
      .select("id")
      .neq("is_active", false);
    if (data) {
      productRoutes = data.map((p: { id: string }) => ({
        url: `${baseUrl}/product/${p.id}`,
        lastModified: now,
        changeFrequency: "weekly" as const,
        priority: 0.7,
      }));
    }
  } catch {
    productRoutes = [];
  }

  return [...staticRoutes, ...categoryRoutes, ...productRoutes];
}
