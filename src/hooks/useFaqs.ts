"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { faqService } from "@/services/faqService";
import { FaqItem } from "@/types";

export interface FaqCategoryGroup {
  label: string;
  items: FaqItem[];
}

export function useFaqs() {
  const [faqs, setFaqs] = useState<FaqItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await faqService.getFaqs();
      setFaqs(data.faqs || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load FAQs");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    faqService
      .getFaqs()
      .then((data) => {
        if (active) setFaqs(data.faqs || []);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : "Failed to load FAQs");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const categories = useMemo<FaqCategoryGroup[]>(() => {
    const map = new Map<string, FaqItem[]>();
    for (const item of faqs) {
      const key = item.category || "General";
      const list = map.get(key) ?? [];
      list.push(item);
      map.set(key, list);
    }
    return Array.from(map.entries()).map(([label, items]) => ({ label, items }));
  }, [faqs]);

  return { faqs, categories, loading, error, refresh };
}
