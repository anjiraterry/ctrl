"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useStore } from "@/context/StoreContext";
import { useProducts } from "@/hooks/useProducts";
import ProductCard from "@/components/cards/ProductCard";
import PageShell from "@/components/layout/PageShell";
import Pagination from "@/components/ui/Pagination";
import RetroLoader from "@/components/ui/RetroLoader";
import { paginateItems } from "@/lib/pagination";

export default function WishlistPage() {
  const { likedProductIds } = useStore();
  const { products, loading } = useProducts();
  const [page, setPage] = useState(1);

  const likedProducts = products.filter((p) => likedProductIds.includes(p.id));

  return (
    <PageShell title="Your Likes">
      <div className="flex justify-end mb-6">
        <Link href="/products/all" className="text-sm text-[#0066FF] hover:underline">
          Explore Store
        </Link>
      </div>

      {loading ? (
        <RetroLoader label="LOADING_LIKES" />
      ) : likedProducts.length === 0 ? (
        <div className="border border-neutral-200 p-10 text-center space-y-4">
          <p className="text-neutral-600 text-sm">
            You haven&apos;t liked any pieces yet. Tap the heart icon on any product to save it here.
          </p>
          <Link
            href="/products/all"
            className="inline-block px-6 py-2.5 bg-[#0066FF] hover:bg-[#0052CC] text-white text-sm font-semibold"
          >
            DISCOVER PRODUCTS
          </Link>
        </div>
      ) : (
        (() => {
          const paged = paginateItems(likedProducts, page, 12);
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
      )}
    </PageShell>
  );
}
