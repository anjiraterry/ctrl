import { apiFetch } from "./apiClient";
import { UserProfile } from "@/types";

export const userService = {
  getProfile: () => apiFetch<UserProfile>("/api/users/profile", { cache: "no-store" }),
  updateProfile: (payload: Record<string, unknown>) =>
    apiFetch<UserProfile>("/api/users/profile", {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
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
