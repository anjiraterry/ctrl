import { apiFetch } from "./apiClient";
import { FaqItem } from "@/types";

export const faqService = {
  getFaqs(): Promise<{ faqs: FaqItem[] }> {
    return apiFetch<{ faqs: FaqItem[] }>("/api/faqs");
  },
};
