import { apiFetch } from "./apiClient";
import { CartItem } from "@/types";

export const cartService = {
  getCart: () => apiFetch<CartItem[]>("/api/users/cart", { cache: "no-store" }),
  addItem: (product_id: string, quantity = 1, selected_variant?: string | null) =>
    apiFetch<CartItem>("/api/users/cart", {
      method: "POST",
      body: JSON.stringify({
        product_id,
        quantity,
        ...(selected_variant ? { selected_variant } : {}),
      }),
    }),
  updateQuantity: (cartItemId: number, quantity: number) =>
    apiFetch<CartItem>(`/api/users/cart/${cartItemId}`, {
      method: "PATCH",
      body: JSON.stringify({ quantity }),
    }),
  removeItem: (cartItemId: number) =>
    apiFetch<{ ok: boolean }>(`/api/users/cart/${cartItemId}`, { method: "DELETE" }),
  clearCart: () => apiFetch<{ ok: boolean }>("/api/users/cart", { method: "DELETE" }),
  getLikes: () =>
    apiFetch<{ productIds?: string[]; tableMissing?: boolean }>("/api/users/likes", {
      cache: "no-store",
    }),
  toggleLike: (product_id: string) =>
    apiFetch<{ liked?: boolean; tableMissing?: boolean }>("/api/users/likes", {
      method: "POST",
      body: JSON.stringify({ product_id }),
    }),
};
