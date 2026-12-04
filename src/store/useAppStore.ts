"use client";

import { create } from "zustand";
import { CartItem, Product, UserProfile } from "@/types";
import { authService } from "@/services/authService";
import { cartService } from "@/services/cartService";
import { productService } from "@/services/productService";
import { getEffectiveProductPrice } from "@/lib/price";

export interface CheckoutRequest {
  items: Array<{
    product_id: string;
    quantity: number;
    selected_variant?: string | null;
    unitPrice?: number;
  }>;
  title: string;
  description: string;
  clearCartOnSuccess?: boolean;
  onSuccess?: (orderId: string) => void;
}

interface ToastState {
  message: string;
  type: "success" | "error";
}

const LIKES_STORAGE_KEY = "pr3ssctrl_likes";
const GUEST_CART_STORAGE_KEY = "pr3ssctrl_guest_cart";

function readStorage<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeStorage(key: string, value: unknown) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage errors
  }
}

interface AppState {
  user: UserProfile | null;
  authLoading: boolean;
  cart: CartItem[];
  cartLoading: boolean;
  likedProductIds: string[];
  heroPlaying: boolean;
  heroIntensity: number;
  isAuthOpen: boolean;
  isCartOpen: boolean;
  searchTerm: string;
  isSearchOpen: boolean;
  checkoutRequest: CheckoutRequest | null;
  toast: ToastState | null;

  setHeroPlaying: (playing: boolean) => void;
  setHeroIntensity: (updater: (prev: number) => number) => void;
  setIsAuthOpen: (open: boolean) => void;
  setIsCartOpen: (open: boolean) => void;
  setSearchTerm: (term: string) => void;
  setIsSearchOpen: (open: boolean) => void;
  openCheckout: (req: CheckoutRequest) => void;
  closeCheckout: () => void;
  showToast: (message: string, type?: "success" | "error") => void;

  bootstrap: () => Promise<void>;
  refreshProfile: () => Promise<UserProfile | null>;
  refreshCart: () => Promise<void>;
  addToCart: (
    product: Product,
    quantity?: number,
    selectedVariant?: string | null
  ) => Promise<boolean>;
  updateCartQuantity: (cartItemId: number, quantity: number) => Promise<void>;
  removeFromCart: (cartItemId: number) => Promise<void>;
  clearCart: () => Promise<void>;
  toggleLike: (productId: string) => Promise<void>;
  logout: () => Promise<void>;
}

export const useAppStore = create<AppState>((set, get) => ({
  user: null,
  authLoading: true,
  cart: [],
  cartLoading: false,
  likedProductIds: [],
  heroPlaying: true,
  heroIntensity: 1,
  isAuthOpen: false,
  isCartOpen: false,
  searchTerm: "",
  isSearchOpen: false,
  checkoutRequest: null,
  toast: null,

  setHeroPlaying: (playing) => set({ heroPlaying: playing }),
  setHeroIntensity: (updater) =>
    set((s) => ({ heroIntensity: updater(s.heroIntensity) })),
  setIsAuthOpen: (open) => set({ isAuthOpen: open }),
  setIsCartOpen: (open) => set({ isCartOpen: open }),
  setSearchTerm: (term) => set({ searchTerm: term }),
  setIsSearchOpen: (open) => set({ isSearchOpen: open }),
  openCheckout: (req) => set({ checkoutRequest: req }),
  closeCheckout: () => set({ checkoutRequest: null }),

  showToast: (message, type = "success") => {
    set({ toast: { message, type } });
    setTimeout(() => {
      if (get().toast?.message === message) {
        set({ toast: null });
      }
    }, 3500);
  },

  bootstrap: async () => {
    try {
      const user = await authService.getProfile();
      set({ user });
      // Merge any guest cart items into the authenticated user's DB cart
      const guestCart = readStorage<CartItem[]>(GUEST_CART_STORAGE_KEY, []);
      if (guestCart.length > 0) {
        await Promise.allSettled(
          guestCart.map((item) =>
            cartService.addItem(item.product_id, item.quantity, item.selected_variant)
          )
        );
        writeStorage(GUEST_CART_STORAGE_KEY, []);
      }
      const [cartData, likesData] = await Promise.all([
        cartService.getCart().catch(() => []),
        cartService.getLikes().catch(() => ({ tableMissing: true })),
      ]);
      set({
        cart: Array.isArray(cartData) ? cartData : [],
        likedProductIds: likesData.tableMissing
          ? readStorage<string[]>(LIKES_STORAGE_KEY, [])
          : "productIds" in likesData && Array.isArray(likesData.productIds)
          ? likesData.productIds
          : [],
      });
    } catch {
      const guestCart = readStorage<CartItem[]>(GUEST_CART_STORAGE_KEY, []);
      set({
        user: null,
        cart: guestCart,
        likedProductIds: readStorage<string[]>(LIKES_STORAGE_KEY, []),
      });
      if (guestCart.length > 0) {
        void get().refreshCart();
      }
    } finally {
      set({ authLoading: false });
    }
  },

  refreshProfile: async () => {
    try {
      const user = await authService.getProfile();
      set({ user, authLoading: false });
      return user;
    } catch {
      set({ user: null, authLoading: false });
      return null;
    }
  },

  refreshCart: async () => {
    if (!get().user) {
      const localCart = readStorage<CartItem[]>(GUEST_CART_STORAGE_KEY, []);
      if (localCart.length === 0) {
        set({ cart: [], cartLoading: false });
        return;
      }
      try {
        const liveProducts = await productService.list();
        const productMap = new Map(liveProducts.map((p) => [p.id, p]));
        const reconciled = localCart
          .filter((item) => productMap.has(item.product_id))
          .map((item) => {
            const prod = productMap.get(item.product_id)!;
            const pricing = getEffectiveProductPrice(prod);
            return {
              ...item,
              title: prod.title ?? item.title,
              price: pricing.isPreorder ? String(pricing.unitPrice) : (prod.price ?? item.price),
              img: prod.img ?? item.img,
              stock: prod.stock,
              allow_preorder: Boolean(prod.allow_preorder),
              preorder_discount_percent: prod.preorder_discount_percent ?? 0,
              is_preorder: pricing.isPreorder,
            };
          });
        writeStorage(GUEST_CART_STORAGE_KEY, reconciled);
        set({ cart: reconciled, cartLoading: false });
      } catch {
        set({ cart: localCart, cartLoading: false });
      }
      return;
    }
    set({ cartLoading: true });
    try {
      const data = await cartService.getCart();
      set({ cart: Array.isArray(data) ? data : [] });
    } catch {
      set({ cart: [] });
    } finally {
      set({ cartLoading: false });
    }
  },

  addToCart: async (product, quantity = 1, selectedVariant = null) => {
    const { user, showToast, refreshCart } = get();
    const isOutOfStock = typeof product.stock === "number" && product.stock <= 0;
    const isPreorder = isOutOfStock && Boolean(product.allow_preorder);
    const normalizedVariant = selectedVariant?.trim() || null;

    if (isOutOfStock && !isPreorder) {
      showToast("This product is currently out of stock", "error");
      return false;
    }
    if (isPreorder && !user) {
      showToast("Please sign in or create an account to preorder out-of-stock items.", "error");
      set({ isAuthOpen: true });
      return false;
    }
    if (!user) {
      const prev = get().cart;
      const existing = prev.find(
        (i) =>
          i.product_id === product.id &&
          (i.selected_variant ?? null) === normalizedVariant
      );
      const desiredQty = (existing?.quantity ?? 0) + quantity;
      const finalQty =
        typeof product.stock === "number"
          ? Math.min(99, Math.min(desiredQty, product.stock))
          : Math.min(99, desiredQty);
      const next = existing
        ? prev.map((i) =>
            i.product_id === product.id &&
            (i.selected_variant ?? null) === normalizedVariant
              ? { ...i, quantity: finalQty }
              : i
          )
        : [
            ...prev,
            {
              id: Date.now(),
              user_id: "guest",
              product_id: product.id,
              title: product.title,
              description: product.description ?? null,
              price: product.price || "0",
              img: product.img ?? null,
              stock: product.stock,
              selected_variant: normalizedVariant,
              quantity: finalQty,
            },
          ];
      writeStorage(GUEST_CART_STORAGE_KEY, next);
      set({ cart: next });
      showToast(`${product.title} added to cart`);
      return true;
    }

    try {
      await cartService.addItem(product.id, quantity, normalizedVariant);
      await refreshCart();
      showToast(`${product.title} added to cart`);
      return true;
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to add item to cart", "error");
      return false;
    }
  },

  updateCartQuantity: async (cartItemId, quantity) => {
    if (quantity < 1) return;
    const { user, showToast } = get();
    if (!user) {
      const next = get().cart.map((item) => {
        if (item.id !== cartItemId) return item;
        const maxAllowed =
          !item.is_preorder && typeof item.stock === "number" && item.stock > 0
            ? Math.min(99, item.stock)
            : 99;
        return { ...item, quantity: Math.min(quantity, maxAllowed) };
      });
      writeStorage(GUEST_CART_STORAGE_KEY, next);
      set({ cart: next });
      return;
    }
    try {
      const updated = await cartService.updateQuantity(cartItemId, quantity);
      set((s) => ({
        cart: s.cart.map((item) => (item.id === cartItemId ? updated : item)),
      }));
    } catch {
      showToast("Could not update quantity", "error");
    }
  },

  removeFromCart: async (cartItemId) => {
    const { user, showToast } = get();
    if (!user) {
      const next = get().cart.filter((item) => item.id !== cartItemId);
      writeStorage(GUEST_CART_STORAGE_KEY, next);
      set({ cart: next });
      return;
    }
    try {
      await cartService.removeItem(cartItemId);
      set((s) => ({ cart: s.cart.filter((item) => item.id !== cartItemId) }));
    } catch {
      showToast("Could not remove item", "error");
    }
  },

  clearCart: async () => {
    const { user, showToast } = get();
    if (!user) {
      writeStorage(GUEST_CART_STORAGE_KEY, []);
      set({ cart: [] });
      return;
    }
    try {
      await cartService.clearCart();
      set({ cart: [] });
    } catch {
      showToast("Could not clear cart", "error");
    }
  },

  toggleLike: async (productId) => {
    const { likedProductIds, user, showToast } = get();
    const currentlyLiked = likedProductIds.includes(productId);
    const optimistic = currentlyLiked
      ? likedProductIds.filter((id) => id !== productId)
      : [...likedProductIds, productId];

    set({ likedProductIds: optimistic });
    writeStorage(LIKES_STORAGE_KEY, optimistic);

    if (!user) {
      showToast(currentlyLiked ? "Removed from likes" : "Saved to likes");
      return;
    }

    try {
      const data = await cartService.toggleLike(productId);
      if (!data.tableMissing && typeof data.liked === "boolean") {
        const synced = data.liked
          ? Array.from(new Set([...likedProductIds, productId]))
          : likedProductIds.filter((id) => id !== productId);
        set({ likedProductIds: synced });
        writeStorage(LIKES_STORAGE_KEY, synced);
      }
    } catch {
      // optimistic state preserved
    }
    showToast(currentlyLiked ? "Removed from likes" : "Saved to likes");
  },

  logout: async () => {
    await authService.logout().catch(() => {});
    writeStorage(LIKES_STORAGE_KEY, []);
    set({ user: null, cart: [], likedProductIds: [], isCartOpen: false });
    get().showToast("Logged out");
  },
}));
