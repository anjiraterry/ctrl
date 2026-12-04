import { apiFetch } from "./apiClient";
import { Product } from "@/types";

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  link?: string | null;
  is_read: boolean;
}

export const notificationService = {
  list: () => apiFetch<NotificationItem[]>("/api/notifications", { cache: "no-store" }),
  markAllRead: () =>
    apiFetch<{ ok: boolean }>("/api/notifications", {
      method: "PATCH",
      body: JSON.stringify({}),
    }),
};

export const productService = {
  list: () => apiFetch<Product[]>("/api/products"),
  watchRestock: (productId: string, email: string) =>
    apiFetch<{ message: string }>(`/api/products/${productId}/watch`, {
      method: "POST",
      body: JSON.stringify({ email }),
    }),
};
