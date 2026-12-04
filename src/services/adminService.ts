import { apiFetch } from "./apiClient";
import { Category, Order, Product, UserProfile } from "@/types";

export interface AdminOverviewResponse {
  orders: Order[];
  products: Product[];
  users: UserProfile[];
  categories: Category[];
  insights: {
    totalRevenue: number;
    totalCost: number;
    netProfit: number;
    inventoryCapital: number;
    projectedRetailValue: number;
    totalOrders: number;
    paidOrders: number;
    pendingOrders: number;
    totalProducts: number;
    lowStockProducts: number;
    totalUsers: number;
  };
}

export const adminService = {
  getOverview: () => apiFetch<AdminOverviewResponse>("/api/admin/overview", { cache: "no-store" }),
  createCategory: (payload: { name: string; parent_id?: number | null }) =>
    apiFetch<Category>("/api/admin/categories", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updateCategory: (
    id: number,
    payload: { name?: string; slug?: string; parent_id?: number | null; sort_order?: number }
  ) =>
    apiFetch<Category>(`/api/admin/categories/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
  deleteCategory: (id: number) =>
    apiFetch<{ message: string }>(`/api/admin/categories/${id}`, { method: "DELETE" }),
  saveProduct: (payload: Record<string, unknown>, id?: string) =>
    apiFetch<{ product: Product; warning?: string }>(
      id ? `/api/admin/products/${id}` : "/api/admin/products",
      {
        method: id ? "PATCH" : "POST",
        body: JSON.stringify(payload),
      }
    ),
  deleteProduct: (id: string) =>
    apiFetch<{ message: string }>(`/api/admin/products/${id}`, { method: "DELETE" }),
  updateOrder: (
    orderId: string,
    payload: { delivery_status?: string; payment_status?: string; tracking_number?: string }
  ) =>
    apiFetch<Order>(`/api/admin/orders/${orderId}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
  getFaqs: () =>
    apiFetch<{ faqs: import("@/types").FaqItem[] }>("/api/admin/faqs"),
  createFaq: (payload: {
    category: string;
    title: string;
    content: string;
    sort_order?: number;
  }) =>
    apiFetch<{ faq: import("@/types").FaqItem }>("/api/admin/faqs", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updateFaq: (
    id: number,
    payload: Partial<{ category: string; title: string; content: string; sort_order: number }>
  ) =>
    apiFetch<{ faq: import("@/types").FaqItem }>(`/api/admin/faqs/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
  deleteFaq: (id: number) =>
    apiFetch<{ deleted: boolean }>(`/api/admin/faqs/${id}`, { method: "DELETE" }),
  getDeliveryZones: () =>
    apiFetch<{ zones: import("@/types").DeliveryZone[] }>("/api/admin/delivery-zones"),
  createDeliveryZone: (payload: {
    zone_type: "abuja_area" | "state" | "international";
    name: string;
    fee: number;
    is_active?: boolean;
  }) =>
    apiFetch<{ zone: import("@/types").DeliveryZone }>("/api/admin/delivery-zones", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updateDeliveryZone: (
    id: number,
    payload: Partial<{
      zone_type: "abuja_area" | "state" | "international";
      name: string;
      fee: number;
      is_active: boolean;
    }>
  ) =>
    apiFetch<{ zone: import("@/types").DeliveryZone }>(`/api/admin/delivery-zones/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
  deleteDeliveryZone: (id: number) =>
    apiFetch<{ deleted: boolean }>(`/api/admin/delivery-zones/${id}`, { method: "DELETE" }),
  getCoupons: () =>
    apiFetch<
      Array<{
        id: string;
        code: string;
        discount_percent: number;
        active: boolean;
        max_uses: number | null;
        used_count: number;
        expires_at: string | null;
      }>
    >("/api/admin/coupons"),
  createCoupon: (payload: {
    code: string;
    discount_percent: number;
    max_uses?: number | null;
    expires_at?: string | null;
  }) =>
    apiFetch<{ id: string }>("/api/admin/coupons", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  deleteCoupon: (id: string) =>
    apiFetch<{ message: string }>(`/api/admin/coupons?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    }),
  cleanupStaleOrders: (hours = 48) =>
    apiFetch<{ expiredCount: number; cutoffHours: number }>("/api/admin/orders/cleanup", {
      method: "POST",
      body: JSON.stringify({ hours }),
    }),
};
