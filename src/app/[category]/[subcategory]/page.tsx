import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import CategoryPage from "@/components/pages/CategoryPage";
import { resolveCategoryPageData } from "@/lib/category-queries";
import { formatCategoryLabel, getCategorySlug } from "@/lib/categories";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ category: string; subcategory: string }>;
}): Promise<Metadata> {
  const { category, subcategory } = await params;
  const data = await resolveCategoryPageData(category, subcategory);

  if (!data || !data.activeSubcategory) {
    return {
      title: "Collection Not Found",
    };
  }

  const topSlug = getCategorySlug(data.topCategory);
  const subSlug = getCategorySlug(data.activeSubcategory);

  return {
    title: `${data.title} — ${formatCategoryLabel(data.topCategory.name)}`,
    description: data.description,
    alternates: {
      canonical: `/${topSlug}/${subSlug}`,
    },
  };
}

export default async function SubcategoryPage({
  params,
}: {
  params: Promise<{ category: string; subcategory: string }>;
}) {
  const { category, subcategory } = await params;
  const data = await resolveCategoryPageData(category, subcategory);

  if (!data || !data.activeSubcategory) {
    notFound();
  }

  const topSlug = getCategorySlug(data.topCategory);
  const subSlug = getCategorySlug(data.activeSubcategory);

  return (
    <CategoryPage
      title={data.title}
      description={data.description}
      topSlug={topSlug}
      topLabel={formatCategoryLabel(data.topCategory.name)}
      subcategories={data.topCategory.children}
      activeSubSlug={subSlug}
      products={data.products}
      breadcrumbs={data.breadcrumbs}
    />
  );
}
