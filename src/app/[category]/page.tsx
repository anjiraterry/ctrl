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
  params: Promise<{ category: string }>;
}): Promise<Metadata> {
  const { category } = await params;
  const data = await resolveCategoryPageData(category);

  if (!data) {
    return {
      title: "Collection Not Found",
    };
  }

  return {
    title: data.title,
    description: data.description,
    alternates: {
      canonical: `/${getCategorySlug(data.topCategory)}`,
    },
  };
}

export default async function TopCategoryPage({
  params,
}: {
  params: Promise<{ category: string }>;
}) {
  const { category } = await params;
  const data = await resolveCategoryPageData(category);

  if (!data) {
    notFound();
  }

  const topSlug = getCategorySlug(data.topCategory);

  return (
    <CategoryPage
      title={data.title}
      description={data.description}
      topSlug={topSlug}
      topLabel={formatCategoryLabel(data.topCategory.name)}
      subcategories={data.topCategory.children}
      products={data.products}
      breadcrumbs={data.breadcrumbs}
    />
  );
}
