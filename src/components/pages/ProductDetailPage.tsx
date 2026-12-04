"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Heart, ShoppingBag, ShoppingCart } from "lucide-react";
import { Product } from "@/types";
import { formatNaira, getEffectiveProductPrice, parsePrice } from "@/lib/price";
import { useStore } from "@/context/StoreContext";
import { useFlutterwaveCheckout } from "@/hooks/useFlutterwaveCheckout";
import { useRestockWatch } from "@/hooks/useRestockWatch";
import {
  formatCategoryLabel,
  getCategoryHref,
  getCategorySlug,
  LEGACY_CATEGORY_PARENT_MAP,
} from "@/lib/categories";

export default function ProductDetailClient({ product }: { product: Product }) {
  const { user, setIsAuthOpen, addToCart, showToast, likedProductIds, toggleLike } = useStore();
  const { startCheckout, paying } = useFlutterwaveCheckout();
  const {
    email: watchEmail,
    setEmail: setWatchEmail,
    watching,
    watched,
    subscribe: handleWatchRestock,
  } = useRestockWatch(product.id);

  const [quantity, setQuantity] = useState(1);
  const [adding, setAdding] = useState(false);

  const galleryImages = Array.from(
    new Set(
      [product.img, ...(Array.isArray(product.gallery) ? product.gallery : [])].filter(
        (src): src is string => Boolean(src && src.trim())
      )
    )
  );
  const [activeImage, setActiveImage] = useState<string>(galleryImages[0] || "/img/pc2.png");

  const variantOptions: string[] = Array.isArray(product.variants)
    ? product.variants.flatMap((v) =>
        typeof v === "string" ? [v] : Array.isArray(v?.options) ? v.options : []
      )
    : [];
  const [selectedVariant, setSelectedVariant] = useState<string>(variantOptions[0] || "");

  const isLiked = likedProductIds.includes(product.id);
  const { unitPrice, basePrice, isPreorder, discountPercent } = getEffectiveProductPrice(product);
  const maxStock =
    !isPreorder && typeof product.stock === "number" && product.stock > 0 ? product.stock : 99;
  const isOutOfStock = product.stock === 0 && !isPreorder;
  const oldPrice = isPreorder
    ? basePrice
    : product.old_price
    ? parsePrice(product.old_price)
    : null;

  const handleAddToCart = async () => {
    if (isOutOfStock) {
      showToast("This product is currently out of stock", "error");
      return;
    }
    setAdding(true);
    await addToCart(product, quantity, selectedVariant || null);
    setAdding(false);
  };

  const handleBuyNow = () => {
    if (isOutOfStock) {
      showToast("This product is currently out of stock", "error");
      return;
    }
    if (isPreorder && !user) {
      showToast("Please sign in or create an account to preorder out-of-stock items.", "error");
      setIsAuthOpen(true);
      return;
    }
    startCheckout({
      items: [
        {
          product_id: product.id,
          quantity,
          selected_variant: selectedVariant || null,
          unitPrice,
        },
      ],
      title: isPreorder ? `PR3SSCTRL Preorder — ${product.title}` : `PR3SSCTRL — ${product.title}`,
      description: `${isPreorder ? "Preorder" : "Payment"} for ${quantity}x ${product.title}`,
      clearCartOnSuccess: false,
    });
  };

  const topSlug = product.category
    ? product.category.parent
      ? getCategorySlug(product.category.parent)
      : getCategorySlug(product.category)
    : undefined;
  const subSlug = product.subcategory
    ? product.subcategory.trim().toLowerCase()
    : product.category?.parent
      ? getCategorySlug(product.category)
      : undefined;
  const categoryHref =
    topSlug && subSlug
      ? `/${topSlug}/${subSlug}`
      : product.category
        ? getCategoryHref(
            product.category,
            product.category.parent ? [product.category.parent] : []
          )
        : "/products/all";
  const parentSlug = topSlug && subSlug ? topSlug : product.category
    ? product.category.parent
      ? getCategorySlug(product.category.parent)
      : LEGACY_CATEGORY_PARENT_MAP[getCategorySlug(product.category)]
    : undefined;

  return (
    <div className="w-full max-w-[1600px] mx-auto min-h-[calc(100svh-76px)] sm:min-h-[calc(100svh-90px)] px-4 sm:px-6 lg:px-10 py-8 md:py-12 flex flex-col justify-center">
      <nav aria-label="Breadcrumb" className="mb-6">
        <ol className="flex flex-wrap items-center gap-1.5 text-sm uppercase tracking-wider text-neutral-600">
          <li>
            <Link href="/" className="hover:text-[#0066FF] transition-colors">
              Home
            </Link>
          </li>
          {parentSlug && (
            <>
              <li aria-hidden="true">/</li>
              <li>
                <Link href={`/${parentSlug}`} className="hover:text-[#0066FF] transition-colors">
                  {formatCategoryLabel(parentSlug)}
                </Link>
              </li>
            </>
          )}
          {(subSlug || product.category?.name) && (
            <>
              <li aria-hidden="true">/</li>
              <li>
                <Link href={categoryHref} className="hover:text-[#0066FF] transition-colors">
                  {formatCategoryLabel(subSlug || product.category!.name)}
                </Link>
              </li>
            </>
          )}
          <li aria-hidden="true">/</li>
          <li className="text-black font-medium truncate max-w-[220px]">{product.title}</li>
        </ol>
      </nav>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-16 items-center flex-1">
        <div className="space-y-3">
          <div className="bg-neutral-50 border border-neutral-100 overflow-hidden w-full aspect-square md:aspect-auto md:h-[72svh] flex items-center justify-center relative">
            <img
              src={activeImage}
              alt={product.title}
              className="w-full h-full object-contain p-6"
            />
          </div>
          {galleryImages.length > 1 && (
            <div className="flex flex-wrap gap-2">
              {galleryImages.map((src, idx) => (
                <button
                  key={`${src}-${idx}`}
                  type="button"
                  onClick={() => setActiveImage(src)}
                  aria-label={`View image ${idx + 1}`}
                  className={`w-16 h-16 border bg-neutral-50 overflow-hidden cursor-pointer ${
                    activeImage === src ? "border-[#0066FF] ring-1 ring-[#0066FF]" : "border-neutral-200 hover:border-black"
                  }`}
                >
                  <img src={src} alt="" className="w-full h-full object-contain p-1" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-col gap-6 max-w-xl">
          <div>
            {(subSlug || product.category?.name) && (
              <Link
                href={categoryHref}
                className="text-sm font-medium uppercase tracking-widest text-neutral-600 hover:text-black"
              >
                {subSlug || product.category?.name}
              </Link>
            )}
            <h1 className="font-retro text-2xl md:text-3xl uppercase mt-1">{product.title}</h1>
          </div>

          <div className="flex items-baseline gap-4">
            <span className="text-3xl font-retro text-[#0066FF] font-medium">
              {formatNaira(unitPrice)}
            </span>
            {oldPrice && oldPrice > unitPrice && (
              <span className="text-lg font-retro text-neutral-400 line-through">
                {formatNaira(oldPrice)}
              </span>
            )}
          </div>

          <p className="text-base text-neutral-700 leading-relaxed">
            {product.description ||
              "Signature PR3SSCTRL piece crafted to elevate your everyday fit."}{" "}
            {isPreorder
              ? `Out of stock — open for preorder${
                  discountPercent > 0 ? ` (${discountPercent}% off)` : ""
                } for registered members.`
              : typeof product.stock === "number"
              ? product.stock > 0
                ? `${product.stock} unit(s) currently in stock.`
                : "Currently out of stock."
              : "In stock and ready to ship."}
          </p>

          {variantOptions.length > 0 && (
            <div className="space-y-2">
              <div className="text-xs font-mono uppercase text-neutral-600">
                Option: <span className="text-black font-semibold">{selectedVariant}</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {variantOptions.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setSelectedVariant(opt)}
                    className={`px-3 py-1.5 text-xs font-mono uppercase border transition-colors cursor-pointer ${
                      selectedVariant === opt
                        ? "bg-[#0066FF] border-[#0066FF] text-white"
                        : "bg-white border-neutral-300 text-neutral-800 hover:border-black"
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              className="w-11 h-11 bg-neutral-100 hover:bg-neutral-200 flex items-center justify-center text-lg cursor-pointer"
            >
              -
            </button>
            <span className="w-8 text-center font-semibold">{quantity}</span>
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.min(maxStock, q + 1))}
              className="w-11 h-11 bg-neutral-100 hover:bg-neutral-200 flex items-center justify-center text-lg cursor-pointer"
            >
              +
            </button>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <button
              type="button"
              disabled={adding || isOutOfStock}
              onClick={handleAddToCart}
              className="w-full sm:w-60 py-3 px-5 border border-neutral-900 bg-transparent text-neutral-900 hover:bg-neutral-900 hover:text-white disabled:border-neutral-300 disabled:text-neutral-400 disabled:hover:bg-transparent font-semibold text-sm flex items-center justify-center gap-2.5 transition-colors cursor-pointer"
            >
              <ShoppingCart className="w-4 h-4" />
              {adding ? "ADDING..." : isPreorder ? "ADD PREORDER" : "ADD TO CART"}
            </button>

            <button
              type="button"
              disabled={paying || isOutOfStock}
              onClick={handleBuyNow}
              className="w-full sm:w-60 py-3 px-5 bg-[#0066FF] hover:bg-[#0052CC] disabled:bg-neutral-300 text-white font-semibold text-sm flex items-center justify-center gap-2.5 transition-colors cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4" />
              {paying ? "PROCESSING..." : isPreorder ? "PREORDER NOW" : "BUY NOW"}
            </button>
          </div>

          <button
            type="button"
            onClick={() => void toggleLike(product.id)}
            className="inline-flex items-center gap-2 text-sm text-[#0066FF] hover:underline w-fit cursor-pointer"
          >
            <Heart className={`w-4 h-4 ${isLiked ? "fill-[#0066FF]" : ""}`} />
            {isLiked ? "SAVED IN LIKES" : "ADD TO LIKES"}
          </button>

          {(isOutOfStock || isPreorder) && (
            <form onSubmit={handleWatchRestock} className="border border-neutral-200 bg-neutral-50 p-4 space-y-2.5 max-w-md">
              <div className="text-xs font-retro uppercase text-neutral-800">
                {isPreorder ? "Or Watch for Restock Alert" : "Out of Stock — Watch for Restock"}
              </div>
              {watched ? (
                <p className="text-xs text-green-700 font-semibold">
                  We&apos;ll notify you as soon as this piece is back in stock.
                </p>
              ) : (
                <div className="flex gap-2">
                  <input
                    type="email"
                    value={watchEmail}
                    onChange={(e) => setWatchEmail(e.target.value)}
                    placeholder="Enter email for restock alert"
                    className="flex-1 px-3 py-2 border border-neutral-300 bg-white text-xs focus:outline-none focus:border-[#0066FF]"
                    required
                  />
                  <button
                    type="submit"
                    disabled={watching}
                    className="px-4 py-2 bg-[#0066FF] hover:bg-[#0052CC] text-white text-xs font-semibold uppercase cursor-pointer"
                  >
                    {watching ? "..." : "Notify Me"}
                  </button>
                </div>
              )}
            </form>
          )}

          <hr className="border-neutral-200 my-2" />

          <div className="space-y-2 text-sm text-neutral-600">
            <div>Product Type: {product.category?.name?.toUpperCase() || "ACCESSORY"}</div>
            <div>Brand: PR3SSCTRL</div>
            <div>
              Questions? Visit our{" "}
              <Link href="/faq" className="underline text-neutral-800 hover:text-[#0066FF]">
                FAQ
              </Link>
              .
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
