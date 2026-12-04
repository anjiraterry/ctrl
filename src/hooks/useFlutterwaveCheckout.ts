"use client";

import { useCallback, useState } from "react";
import { useStore } from "@/context/StoreContext";

export interface CheckoutItemInput {
  product_id: string;
  quantity: number;
  selected_variant?: string | null;
  unitPrice?: number;
}

export function useFlutterwaveCheckout() {
  const { openCheckout, showToast } = useStore();
  const [paying] = useState(false);

  const startCheckout = useCallback(
    ({
      items,
      title,
      description,
      clearCartOnSuccess = false,
      onSuccess,
    }: {
      items: CheckoutItemInput[];
      title: string;
      description: string;
      clearCartOnSuccess?: boolean;
      onSuccess?: (orderId: string) => void;
    }) => {
      if (items.length === 0) {
        showToast("No items to checkout", "error");
        return;
      }

      openCheckout({
        items,
        title,
        description,
        clearCartOnSuccess,
        onSuccess,
      });
    },
    [openCheckout, showToast]
  );

  return { startCheckout, paying };
}
