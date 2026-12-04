"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import ProductCard from "@/components/cards/ProductCard";
import Pagination from "@/components/ui/Pagination";
import { paginateItems } from "@/lib/pagination";
import { Category, Product } from "@/types";
import { parsePrice } from "@/lib/price";
import { formatCategoryLabel, getCategorySlug } from "@/lib/categories";

interface CategoryCatalogViewProps {
  title: string;
  description: string;
  topSlug: string;
  topLabel: string;
  subcategories: Category[];
  activeSubSlug?: string;
  products: Product[];
  breadcrumbs: Array<{ label: string; href: string }>;
}

type SortOption = "featured" | "price-asc" | "price-desc" | "title-asc";

export default function CategoryCatalogView({
  title,
  description,
  topSlug,
  topLabel,
  subcategories,
  activeSubSlug,
  products,
  breadcrumbs,
}: CategoryCatalogViewProps) {
  const [sortBy, setSortBy] = useState<SortOption>("featured");
  const [page, setPage] = useState(1);

  const sortedProducts = useMemo(() => {
    const list = [...products];
    switch (sortBy) {
      case "price-asc":
        return list.sort((a, b) => parsePrice(a.price) - parsePrice(b.price));
      case "price-desc":
        return list.sort((a, b) => parsePrice(b.price) - parsePrice(a.price));
      case "title-asc":
        return list.sort((a, b) => a.title.localeCompare(b.title));
      default:
        return list;
    }
  }, [products, sortBy]);

  return (
    <div className="w-full max-w-[1600px] mx-auto min-h-[calc(100svh-76px)] sm:min-h-[calc(100svh-90px)] px-4 sm:px-6 lg:px-10 py-10">
      {/* Breadcrumbs */}
      <nav aria-label="Breadcrumb" className="mb-6">
        <ol className="flex flex-wrap items-center gap-1.5 text-sm uppercase tracking-wider text-neutral-600">
          {breadcrumbs.map((crumb, idx) => {
            const isLast = idx === breadcrumbs.length - 1;
            return (
              <li key={crumb.href} className="flex items-center gap-1.5">
                {idx > 0 && <ChevronRight className="w-3.5 h-3.5 text-neutral-400" />}
                {isLast ? (
                  <span className="text-black font-medium">{crumb.label}</span>
                ) : (
                  <Link href={crumb.href} className="hover:text-[#0066FF] transition-colors">
                    {crumb.label}
                  </Link>
                )}
              </li>
            );
          })}
        </ol>
      </nav>

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-neutral-200 pb-6 mb-8">
        <div>
          <h1 className="font-retro text-2xl sm:text-3xl md:text-4xl tracking-[2px] uppercase text-black">
            {title}
          </h1>
          <p className="text-base text-neutral-600 mt-2 max-w-2xl">{description}</p>
        </div>

        <div className="flex items-center gap-3 self-start md:self-auto">
          <span className="text-sm uppercase tracking-wider text-neutral-600">
            {sortedProducts.length} {sortedProducts.length === 1 ? "item" : "items"}
          </span>
          {sortedProducts.length > 1 && (
            <select
              aria-label="Sort products"
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value as SortOption);
                setPage(1);
              }}
              className="border border-neutral-300 bg-white px-3 py-2 text-xs uppercase tracking-wider text-neutral-800 focus:outline-none focus:border-[#0066FF]"
            >
              <option value="featured">Sort: Featured</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="title-asc">Name: A–Z</option>
            </select>
          )}
        </div>
      </div>

      {/* Subcategory filter pills */}
      {subcategories.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 mb-8">
          <Link
            href={`/${topSlug}`}
            className={`px-4 py-2 text-xs font-retro uppercase tracking-wider border transition-colors ${
              !activeSubSlug
                ? "bg-[#0066FF] text-white border-[#0066FF]"
                : "bg-white text-neutral-700 border-neutral-300 hover:border-black"
            }`}
          >
            All {topLabel}
          </Link>
          {subcategories.map((sub) => {
            const subSlug = getCategorySlug(sub);
            const isActive = activeSubSlug === subSlug;
            return (
              <Link
                key={subSlug}
                href={`/${topSlug}/${subSlug}`}
                className={`px-4 py-2 text-xs font-retro uppercase tracking-wider border transition-colors ${
                  isActive
                    ? "bg-[#0066FF] text-white border-[#0066FF]"
                    : "bg-white text-neutral-700 border-neutral-300 hover:border-black"
                }`}
              >
                {formatCategoryLabel(sub.name)}
              </Link>
            );
          })}
        </div>
      )}

      {/* Product Grid or Coming Soon State */}
      {sortedProducts.length > 0 ? (
        (() => {
          const paged = paginateItems(sortedProducts, page, 12);
          return (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 justify-items-center">
                {paged.items.map((item) => (
                  <ProductCard key={item.id} item={item} />
                ))}
              </div>
              <Pagination
                currentPage={paged.page}
                totalPages={paged.totalPages}
                totalItems={paged.totalItems}
                pageSize={paged.pageSize}
                onPageChange={setPage}
              />
            </>
          );
        })()
      ) : (
        <div className="border border-neutral-200 bg-neutral-50 px-6 py-16 text-center max-w-2xl mx-auto">
          <span className="inline-block bg-[#0066FF] text-white font-retro text-xs uppercase tracking-[0.2em] px-3 py-1 mb-4">
            Coming Soon
          </span>
          <h2 className="font-retro text-xl sm:text-2xl uppercase text-black mb-3">
            {title} Drop In Progress
          </h2>
          <p className="text-sm text-neutral-600 leading-relaxed mb-6">
            We&apos;re curating the first {title.toLowerCase()} pieces for PR3SSCTRL. Check back soon or explore our live collections in the meantime.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/jewelry"
              className="px-5 py-2.5 border border-neutral-900 bg-transparent text-neutral-900 hover:bg-[#0066FF] hover:border-[#0066FF] hover:text-white font-retro text-xs uppercase tracking-wider transition-colors"
            >
              Shop Jewelry
            </Link>
            <Link
              href="/#contact"
              className="px-5 py-2.5 border border-neutral-300 hover:border-black text-neutral-800 font-retro text-xs uppercase tracking-wider transition-colors"
            >
              Get Notified
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
