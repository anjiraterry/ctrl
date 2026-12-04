"use client";

import { useEffect, useState } from "react";
import { Product } from "@/types";
import { productService } from "@/services/productService";

export function useProducts(enabled = true) {
  const [products, setProducts] = useState<Product[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!enabled || products !== null) return;
    let cancelled = false;

    productService
      .list()
      .then((data) => {
        if (!cancelled) setProducts(Array.isArray(data) ? data : []);
      })
      .catch((err) => {
        if (!cancelled) {
          setProducts([]);
          setError(err instanceof Error ? err.message : "Failed to load products");
        }
      });

    return () => {
      cancelled = true;
    };
  }, [enabled, products]);

  return {
    products: products ?? [],
    loading: enabled && products === null,
    error,
  };
}
