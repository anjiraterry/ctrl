"use client";

import { useState } from "react";
import { productService } from "@/services/productService";
import { useAppStore } from "@/store/useAppStore";

export function useRestockWatch(productId: string) {
  const user = useAppStore((s) => s.user);
  const showToast = useAppStore((s) => s.showToast);
  const [email, setEmail] = useState(user?.email || "");
  const [watching, setWatching] = useState(false);
  const [watched, setWatched] = useState(false);

  const subscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetEmail = (email || user?.email || "").trim();
    if (!targetEmail || !targetEmail.includes("@")) {
      showToast("Please enter a valid email for restock alerts", "error");
      return;
    }
    setWatching(true);
    try {
      await productService.watchRestock(productId, targetEmail);
      setWatched(true);
      showToast("You'll be notified when this item is restocked!");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Could not subscribe to restock alert",
        "error"
      );
    } finally {
      setWatching(false);
    }
  };

  return { email, setEmail, watching, watched, subscribe };
}
