"use client";

import React from "react";
import { X, Search } from "lucide-react";
import { useSearch } from "@/hooks/useSearch";
import ProductCard from "@/components/cards/ProductCard";

export default function SearchModal() {
  const {
    searchTerm,
    setSearchTerm,
    isSearchOpen,
    setIsSearchOpen,
    results: filtered,
    loading,
  } = useSearch();

  if (!isSearchOpen) return null;

  return (
    <div className="fixed inset-0 z-[2000] bg-black/50 flex items-start justify-center p-4 pt-20 overflow-y-auto">
      <div className="bg-white w-full max-w-5xl p-6 shadow-2xl relative">
        <div className="flex items-center justify-between gap-4 border-b border-neutral-200 pb-4 mb-6">
          <div className="flex items-center gap-2 flex-1 border border-neutral-300 px-3 py-2">
            <Search className="w-4 h-4 text-neutral-500" />
            <input
              type="text"
              autoFocus
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search products..."
              className="w-full outline-none text-sm"
            />
          </div>
          <button
            type="button"
            onClick={() => setIsSearchOpen(false)}
            className="text-neutral-600 hover:text-black cursor-pointer"
            aria-label="Close search"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {loading ? (
          <p className="text-sm text-neutral-500 py-10 text-center">Loading products...</p>
        ) : filtered.length === 0 ? (
          <p className="text-sm text-neutral-500 py-10 text-center">No products found.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6 justify-items-center">
            {filtered.map((item) => (
              <ProductCard
                key={item.id}
                item={item}
                onSelect={() => setIsSearchOpen(false)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
