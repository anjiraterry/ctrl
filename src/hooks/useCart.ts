"use client";

import { useMemo } from "react";
import { useAppStore } from "@/store/useAppStore";
import { parsePrice } from "@/lib/price";

export function useCart() {
  const cart = useAppStore((s) => s.cart);
  const cartLoading = useAppStore((s) => s.cartLoading);
  const isCartOpen = useAppStore((s) => s.isCartOpen);
  const setIsCartOpen = useAppStore((s) => s.setIsCartOpen);
  const addToCart = useAppStore((s) => s.addToCart);
  const updateCartQuantity = useAppStore((s) => s.updateCartQuantity);
  const removeFromCart = useAppStore((s) => s.removeFromCart);
  const clearCart = useAppStore((s) => s.clearCart);
  const refreshCart = useAppStore((s) => s.refreshCart);

  const totalCount = useMemo(
    () => cart.reduce((acc, item) => acc + (item.quantity || 1), 0),
    [cart]
  );

  const subtotal = useMemo(
    () => cart.reduce((total, item) => total + parsePrice(item.price) * (item.quantity || 1), 0),
    [cart]
  );

  return {
    cart,
    cartLoading,
    totalCount,
    subtotal,
    isCartOpen,
    setIsCartOpen,
    addToCart,
    updateCartQuantity,
    removeFromCart,
    clearCart,
    refreshCart,
  };
}
