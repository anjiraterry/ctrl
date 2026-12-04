import axios, { AxiosError, AxiosRequestConfig } from "axios";

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export const http = axios.create({
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

export async function apiFetch<T>(url: string, init?: RequestInit): Promise<T> {
  try {
    const config: AxiosRequestConfig = {
      url,
      method: (init?.method as AxiosRequestConfig["method"]) || "GET",
      data: init?.body ? JSON.parse(String(init.body)) : undefined,
      headers: init?.headers as Record<string, string> | undefined,
    };
    const response = await http.request<T | { success: true; data: T }>(config);
    const body = response.data as Record<string, unknown> | null;
    if (body && typeof body === "object" && body.success === true && "data" in body) {
      return body.data as T;
    }
    return response.data as T;
  } catch (err) {
    const axiosErr = err as AxiosError<{
      error?: string | { message?: string; code?: string };
      message?: string;
    }>;
    const status = axiosErr.response?.status ?? 500;
    const rawError = axiosErr.response?.data?.error;
    const message =
      (typeof rawError === "string" ? rawError : rawError?.message) ||
      axiosErr.response?.data?.message ||
      axiosErr.message ||
      `Request failed (${status})`;
    throw new ApiError(message, status);
  }
}
