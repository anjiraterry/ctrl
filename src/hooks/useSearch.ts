"use client";

import { useMemo } from "react";
import { useProducts } from "@/hooks/useProducts";
import { useAppStore } from "@/store/useAppStore";

export function useSearch() {
  const searchTerm = useAppStore((s) => s.searchTerm);
  const setSearchTerm = useAppStore((s) => s.setSearchTerm);
  const isSearchOpen = useAppStore((s) => s.isSearchOpen);
  const setIsSearchOpen = useAppStore((s) => s.setIsSearchOpen);

  const { products, loading, error } = useProducts(isSearchOpen);

  const results = useMemo(() => {
    const trimmed = searchTerm.trim().toLowerCase();
    if (!trimmed) return products;
    return products.filter(
      (p) =>
        p.title.toLowerCase().includes(trimmed) ||
        (p.subcategory && p.subcategory.toLowerCase().includes(trimmed))
    );
  }, [products, searchTerm]);

  return {
    searchTerm,
    setSearchTerm,
    isSearchOpen,
    setIsSearchOpen,
    results,
    loading,
    error,
  };
}
