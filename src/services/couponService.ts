import { apiFetch } from "./apiClient";

export interface CouponRecord {
  id: string;
  code: string;
  discount_percent: number;
  active: boolean;
  max_uses: number | null;
  used_count: number;
  expires_at: string | null;
}

export const couponService = {
  validate: (code: string) =>
    apiFetch<{ code: string; discount_percent: number }>("/api/coupons/validate", {
      method: "POST",
      body: JSON.stringify({ code }),
    }),
  listAdmin: () => apiFetch<CouponRecord[]>("/api/admin/coupons", { cache: "no-store" }),
  createAdmin: (payload: { code: string; discount_percent: number; max_uses: number | null }) =>
    apiFetch<CouponRecord>("/api/admin/coupons", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  deleteAdmin: (id: string) =>
    apiFetch<{ message: string }>(`/api/admin/coupons?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    }),
};
