"use client";

import { useCallback, useEffect, useState } from "react";
import { Order } from "@/types";
import { orderService } from "@/services/orderService";
import { useAppStore } from "@/store/useAppStore";

function readGuestOrderTokens(): string[] {
  const tokens = new Map<string, string>();
  try {
    const raw = localStorage.getItem("pr3ssctrl_guest_orders");
    const parsed = raw ? JSON.parse(raw) : [];
    if (Array.isArray(parsed)) {
      for (const entry of parsed) {
        if (entry && typeof entry === "object" && entry.orderId && entry.token) {
          tokens.set(String(entry.orderId), String(entry.token));
        }
      }
    }
  } catch {
    // ignore storage errors
  }

  // Also support cross-device email confirmation links: /orders/<orderId>?token=<guestToken>
  if (typeof window !== "undefined") {
    try {
      const urlToken = new URLSearchParams(window.location.search).get("token")?.trim();
      const match = window.location.pathname.match(/\/orders\/([^/]+)/);
      const pathOrderId = match?.[1] ? decodeURIComponent(match[1]) : "";
      if (urlToken && pathOrderId) {
        tokens.set(pathOrderId, urlToken);
        const persisted = Array.from(tokens.entries())
          .map(([orderId, token]) => ({ orderId, token }))
          .slice(0, 30);
        localStorage.setItem("pr3ssctrl_guest_orders", JSON.stringify(persisted));
      }
    } catch {
      // ignore URL/storage errors
    }
  }

  return Array.from(tokens.entries()).map(([orderId, token]) => `${orderId}:${token}`);
}

export function useOrders() {
  const user = useAppStore((s) => s.user);
  const authLoading = useAppStore((s) => s.authLoading);
  const [orders, setOrders] = useState<Order[]>([]);
  const [fetching, setFetching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);

  const refresh = useCallback(() => {
    setRefreshTick((t) => t + 1);
  }, []);

  useEffect(() => {
    if (authLoading) return;
    let cancelled = false;

    const load = async () => {
      setFetching(true);
      try {
        const guestTokens = readGuestOrderTokens();

        if (!user && guestTokens.length === 0) {
          if (!cancelled) {
            setOrders([]);
            setError(null);
            setFetching(false);
          }
          return;
        }

        const data = await orderService.getOrders(guestTokens);
        if (!cancelled) {
          setOrders(Array.isArray(data) ? data : []);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load orders");
        }
      } finally {
        if (!cancelled) setFetching(false);
      }
    };

    void load();
    return () => {
      cancelled = true;
    };
  }, [user, authLoading, refreshTick]);

  return { orders, fetching, error, refresh };
}
