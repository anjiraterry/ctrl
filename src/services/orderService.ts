import { apiFetch } from "./apiClient";
import { Order } from "@/types";

export interface CreateOrderPayload {
  items: Array<{ product_id: string; quantity: number; selected_variant?: string | null }>;
  couponCode?: string;
  deliveryZoneId?: number;
  clearCartOnSuccess?: boolean;
  customer: {
    name: string;
    email: string;
    phone_number: string;
    address: string;
    city: string;
    state?: string;
    country: string;
  };
}

export const orderService = {
  getOrders: (guestTokens: string[] = []) => {
    const query = guestTokens.length
      ? `?guestTokens=${encodeURIComponent(guestTokens.join(","))}`
      : "";
    return apiFetch<Order[]>(`/api/orders${query}`, { cache: "no-store" });
  },
  createOrder: (payload: CreateOrderPayload) =>
    apiFetch<{
      orderId: string;
      txRef?: string;
      guestToken?: string;
      totalAmount: number;
      paymentStatus: string;
    }>("/api/orders", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  verifyPayment: (payload: {
    transactionId: number;
    orderId: string;
    clearCart: boolean;
    guestToken?: string;
  }) =>
    apiFetch<{ message: string; orderId: string; paymentStatus: string }>(
      "/api/orders/verify-payment",
      {
        method: "POST",
        body: JSON.stringify(payload),
      }
    ),
  cancelOrder: (orderId: string, guestToken?: string) =>
    apiFetch<{ message: string }>(`/api/orders/${encodeURIComponent(orderId)}/cancel`, {
      method: "POST",
      body: JSON.stringify(guestToken ? { guestToken } : {}),
    }),
  retryPayment: (orderId: string, guestToken?: string) =>
    apiFetch<{
      orderId: string;
      txRef: string;
      totalAmount: number;
      customer: { name: string; email: string; phone_number: string };
    }>(`/api/orders/${encodeURIComponent(orderId)}/retry-payment`, {
      method: "POST",
      body: JSON.stringify(guestToken ? { guestToken } : {}),
    }),
};
