"use client";

import React from "react";
import { Trash2, X } from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { useCart } from "@/hooks/useCart";
import { formatNaira, parsePrice } from "@/lib/price";
import { useFlutterwaveCheckout } from "@/hooks/useFlutterwaveCheckout";

export default function CartDrawer() {
  const { authLoading, user, setIsAuthOpen, showToast } = useStore();
  const {
    cart,
    cartLoading,
    subtotal,
    setIsCartOpen,
    removeFromCart,
    updateCartQuantity,
    clearCart,
  } = useCart();

  const { startCheckout, paying } = useFlutterwaveCheckout();

  const hasUnavailableItems = cart.some(
    (item) => typeof item.stock === "number" && item.stock <= 0 && !item.allow_preorder
  );
  const hasOverLimitItems = cart.some(
    (item) =>
      typeof item.stock === "number" &&
      item.stock > 0 &&
      item.quantity > item.stock
  );
  const hasPreorderItems = cart.some((item) => Boolean(item.is_preorder));

  const handleCheckout = () => {
    if (hasUnavailableItems) {
      showToast("Please remove out-of-stock items before checking out.", "error");
      return;
    }
    if (hasOverLimitItems) {
      showToast("Some items exceed available stock. Please adjust quantities.", "error");
      return;
    }
    if (hasPreorderItems && !user) {
      showToast("Please sign in or create an account to preorder.", "error");
      setIsAuthOpen(true);
      return;
    }
    startCheckout({
      items: cart.map((item) => ({
        product_id: item.product_id,
        quantity: item.quantity,
        selected_variant: item.selected_variant ?? null,
        unitPrice: parsePrice(item.price),
      })),
      title: "PR3SSCTRL Cart Checkout",
      description: `Payment for ${cart.length} item(s) in cart`,
      clearCartOnSuccess: true,
      onSuccess: () => setIsCartOpen(false),
    });
  };

  return (
    <div className="absolute right-4 top-[84px] z-50 w-[340px] sm:w-[400px] bg-white p-6 shadow-2xl border border-neutral-200 max-h-[80vh] overflow-y-auto">
      <div className="flex items-center justify-between mb-5">
        <h2 className="text-lg font-medium text-neutral-700">Products in your cart</h2>
        <button
          type="button"
          onClick={() => setIsCartOpen(false)}
          className="text-neutral-500 hover:text-black cursor-pointer"
          aria-label="Close cart"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {authLoading || cartLoading ? (
        <p className="text-sm text-neutral-500 py-6">Loading...</p>
      ) : cart.length === 0 ? (
        <p className="text-sm text-neutral-500 py-6">Your cart is empty.</p>
      ) : (
        <div className="space-y-5">
          <div className="space-y-4">
            {cart.map((item) => (
              <div key={item.id} className="flex items-center gap-4 border-b border-neutral-100 pb-4">
                <img
                  src={item.img || "/img/pc2.png"}
                  alt={item.title}
                  className="w-20 h-20 object-cover bg-neutral-50 flex-shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <h3 className="text-sm font-medium text-neutral-800 uppercase truncate">
                    {item.title}
                  </h3>
                  {item.selected_variant && (
                    <div className="text-[11px] font-mono uppercase text-neutral-500 mt-0.5">
                      Option: {item.selected_variant}
                    </div>
                  )}
                  <div className="text-sm text-[#0066FF] font-semibold mt-1">
                    {item.quantity} x {formatNaira(item.price)}
                  </div>
                  {item.is_preorder && (
                    <div className="text-[11px] font-mono uppercase text-[#0066FF] mt-0.5">
                      Preorder
                      {item.preorder_discount_percent
                        ? ` (${item.preorder_discount_percent}% off)`
                        : ""}
                    </div>
                  )}
                  {typeof item.stock === "number" && item.stock <= 0 && !item.allow_preorder && (
                    <div className="text-[11px] font-mono uppercase text-red-600 mt-0.5">
                      Out of stock — remove to checkout
                    </div>
                  )}
                  {typeof item.stock === "number" && item.stock > 0 && item.quantity > item.stock && (
                    <div className="text-[11px] font-mono uppercase text-amber-700 mt-0.5">
                      Only {item.stock} left in stock
                    </div>
                  )}
                  <div className="flex items-center gap-2 mt-2">
                    <button
                      type="button"
                      disabled={item.quantity <= 1}
                      onClick={() => updateCartQuantity(item.id, item.quantity - 1)}
                      className="w-6 h-6 border border-neutral-300 text-xs flex items-center justify-center hover:bg-neutral-100 disabled:opacity-40 cursor-pointer"
                    >
                      -
                    </button>
                    <span className="text-xs w-4 text-center">{item.quantity}</span>
                    <button
                      type="button"
                      onClick={() => updateCartQuantity(item.id, item.quantity + 1)}
                      className="w-6 h-6 border border-neutral-300 text-xs flex items-center justify-center hover:bg-neutral-100 cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => removeFromCart(item.id)}
                  aria-label="Remove item"
                  className="text-red-500 hover:text-red-700 cursor-pointer"
                >
                  <Trash2 className="w-5 h-5" />
                </button>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between font-semibold text-base pt-2">
            <span>SUBTOTAL</span>
            <span className="font-retro">{formatNaira(subtotal)}</span>
          </div>

          <button
            type="button"
            disabled={paying || hasUnavailableItems || hasOverLimitItems}
            onClick={handleCheckout}
            className="w-full py-3 bg-[#0066FF] hover:bg-[#0052CC] disabled:bg-neutral-300 text-white font-semibold text-sm transition-colors cursor-pointer"
          >
            {paying ? "PROCESSING..." : "PROCEED TO CHECKOUT"}
          </button>

          <button
            type="button"
            onClick={clearCart}
            className="text-xs text-red-600 hover:underline cursor-pointer"
          >
            Reset Cart
          </button>
        </div>
      )}
    </div>
  );
}
