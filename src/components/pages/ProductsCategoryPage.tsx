"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import ProductCard from "@/components/cards/ProductCard";
import Pagination from "@/components/ui/Pagination";
import RetroLoader from "@/components/ui/RetroLoader";
import { paginateItems } from "@/lib/pagination";
import { productService } from "@/services/productService";
import { apiFetch } from "@/services/apiClient";
import { parsePrice } from "@/lib/price";
import { Category, Product } from "@/types";

type SortOption = "newest" | "price-asc" | "price-desc";
type PriceRangeOption = "all" | "0-10000" | "10000-25000" | "25000-50000" | "50000-100000" | "100000+";

export default function ProductsCategoryPage() {
  const params = useParams<{ category?: string }>();
  const rawCategory = params?.category ? decodeURIComponent(params.category) : "all";
  const normalizedParam = rawCategory.trim().toLowerCase();
  const isAll =
    normalizedParam === "all" ||
    normalizedParam === "new" ||
    normalizedParam === "new-arrival";

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<string>(
    isAll ? "all" : normalizedParam
  );
  const [priceRange, setPriceRange] = useState<PriceRangeOption>("all");
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>("newest");
  const [page, setPage] = useState(1);

  useEffect(() => {
    let active = true;
    Promise.allSettled([
      productService.list(),
      apiFetch<{ categories?: Category[] }>("/api/categories"),
    ])
      .then(([prodRes, catRes]) => {
        if (!active) return;
        if (prodRes.status === "fulfilled") {
          setProducts(Array.isArray(prodRes.value) ? prodRes.value : []);
        }
        if (catRes.status === "fulfilled") {
          setCategories(Array.isArray(catRes.value?.categories) ? catRes.value.categories : []);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const topCategories = useMemo(
    () => categories.filter((c) => !c.parent_id),
    [categories]
  );

  const filteredProducts = useMemo(() => {
    let list = [...products];

    if (selectedCategory !== "all") {
      const matchedCat = categories.find(
        (c) => c.name.trim().toLowerCase() === selectedCategory
      );
      if (matchedCat) {
        const childIds = categories
          .filter((c) => c.parent_id === matchedCat.id)
          .map((c) => c.id);
        const allowedIds = new Set([matchedCat.id, ...childIds]);
        list = list.filter((p) => p.category_id && allowedIds.has(p.category_id));
      } else {
        list = [];
      }
    }

    if (inStockOnly) {
      list = list.filter((p) => p.stock === null || p.stock > 0);
    }

    if (priceRange !== "all") {
      if (priceRange === "100000+") {
        list = list.filter((p) => parsePrice(p.price) >= 100000);
      } else {
        const [minStr, maxStr] = priceRange.split("-");
        const min = Number(minStr);
        const max = Number(maxStr);
        list = list.filter((p) => {
          const price = parsePrice(p.price);
          return price >= min && price <= max;
        });
      }
    }

    if (sortBy === "price-asc") {
      list.sort((a, b) => parsePrice(a.price) - parsePrice(b.price));
    } else if (sortBy === "price-desc") {
      list.sort((a, b) => parsePrice(b.price) - parsePrice(a.price));
    } else {
      list.sort((a, b) => String(b.id).localeCompare(String(a.id)));
    }

    return list;
  }, [products, categories, selectedCategory, inStockOnly, priceRange, sortBy]);

  const heading = isAll
    ? "ALL PRODUCTS"
    : rawCategory.replace(/-/g, " ").toUpperCase();

  return (
    <div className="w-full max-w-[1600px] mx-auto min-h-[calc(100svh-76px)] sm:min-h-[calc(100svh-90px)] px-4 sm:px-6 lg:px-10 py-10">
      <h1 className="font-retro text-2xl md:text-3xl tracking-[2px] text-center mb-8">
        {heading}
      </h1>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 border-y border-neutral-200 py-4 mb-8 w-full font-mono text-sm text-black">
        <select
          aria-label="Filter by category"
          value={selectedCategory}
          onChange={(e) => {
            setSelectedCategory(e.target.value);
            setPage(1);
          }}
          className="w-full border border-neutral-300 px-3 py-2 text-sm text-black bg-white outline-none focus:border-black cursor-pointer"
        >
          <option value="all">All Categories</option>
          {topCategories.map((cat) => (
            <option key={cat.id} value={cat.name.trim().toLowerCase()}>
              {cat.name}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by price range"
          value={priceRange}
          onChange={(e) => {
            setPriceRange(e.target.value as PriceRangeOption);
            setPage(1);
          }}
          className="w-full border border-neutral-300 px-3 py-2 text-sm text-black bg-white outline-none focus:border-black cursor-pointer"
        >
          <option value="all">All Prices</option>
          <option value="0-10000">Under ₦10,000</option>
          <option value="10000-25000">₦10,000 – ₦25,000</option>
          <option value="25000-50000">₦25,000 – ₦50,000</option>
          <option value="50000-100000">₦50,000 – ₦100,000</option>
          <option value="100000+">₦100,000+</option>
        </select>

        <label className="flex items-center justify-center sm:justify-start gap-2 border border-neutral-300 px-3 py-2 text-sm text-black bg-white cursor-pointer">
          <input
            type="checkbox"
            checked={inStockOnly}
            onChange={(e) => {
              setInStockOnly(e.target.checked);
              setPage(1);
            }}
            className="accent-black w-4 h-4"
          />
          In stock only
        </label>

        <select
          aria-label="Sort products"
          value={sortBy}
          onChange={(e) => {
            setSortBy(e.target.value as SortOption);
            setPage(1);
          }}
          className="w-full border border-neutral-300 px-3 py-2 text-sm text-black bg-white outline-none focus:border-black cursor-pointer"
        >
          <option value="newest">Newest</option>
          <option value="price-asc">Price: Low to High</option>
          <option value="price-desc">Price: High to Low</option>
        </select>
      </div>

      {loading ? (
        <RetroLoader label="LOADING_CATALOG" />
      ) : filteredProducts.length > 0 ? (
        (() => {
          const paged = paginateItems(filteredProducts, page, 12);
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
        <p className="text-center text-neutral-500 py-16">
          No products match your current filters.
        </p>
      )}
    </div>
  );
}
