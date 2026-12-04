import { apiFetch } from "./apiClient";
import { UserProfile } from "@/types";

export const authService = {
  getProfile: () => apiFetch<UserProfile>("/api/users/profile", { cache: "no-store" }),
  updateProfile: (payload: Record<string, unknown>) =>
    apiFetch<UserProfile>("/api/users/profile", {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
  login: (email: string, password: string) =>
    apiFetch<{ token: string; user: UserProfile }>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
  signup: (payload: { username: string; email: string; phone?: string; password: string }) =>
    apiFetch<{ token: string; user: UserProfile }>("/api/auth/signup", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  logout: () => apiFetch<{ message: string }>("/api/auth/logout", { method: "POST" }),
};
