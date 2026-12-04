"use client";

import React from "react";
import Link from "next/link";
import { Heart } from "lucide-react";
import { Product } from "@/types";
import { formatNaira, getEffectiveProductPrice, parsePrice } from "@/lib/price";
import { useStore } from "@/context/StoreContext";

interface ProductCardProps {
  item: Product;
  onSelect?: () => void;
}

export default function ProductCard({ item, onSelect }: ProductCardProps) {
  const { likedProductIds, toggleLike } = useStore();
  const isLiked = likedProductIds.includes(item.id);
  const { unitPrice: currentPrice, basePrice, isPreorder, discountPercent } =
    getEffectiveProductPrice(item);
  const oldPrice = isPreorder
    ? basePrice
    : item.old_price
    ? parsePrice(item.old_price)
    : 0;

  return (
    <div className="group relative w-full max-w-[280px] p-4 border border-transparent hover:border-[#99C2FF] transition-colors bg-white">
      {/* Like Button */}
      <button
        type="button"
        aria-label={isLiked ? "Unlike product" : "Like product"}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          void toggleLike(item.id);
        }}
        className="absolute top-6 right-6 z-20 p-2 bg-white/90 hover:bg-white rounded-full shadow-sm cursor-pointer transition-transform active:scale-95"
      >
        <Heart
          className={`w-4 h-4 ${
            isLiked ? "fill-[#0066FF] text-[#0066FF]" : "text-neutral-500"
          }`}
        />
      </button>

      <Link href={`/product/${item.id}`} onClick={onSelect} className="block">
        <div className="relative w-full h-[340px] overflow-hidden bg-neutral-50 mb-3">
          {item.is_trending && (
            <span className="absolute top-2 left-2 z-10 bg-[#0066FF] px-2 py-1 text-[11px] font-semibold text-white uppercase">
              Trending
            </span>
          )}
          {!item.is_trending &&
            typeof item.stock === "number" &&
            item.stock <= 3 &&
            item.stock > 0 && (
              <span className="absolute top-2 left-2 z-10 bg-white px-2 py-1 text-[11px] font-semibold text-neutral-800 border border-neutral-200">
                Only {item.stock} left
              </span>
            )}
          {item.stock === 0 && item.allow_preorder && (
            <span className="absolute top-2 left-2 z-10 bg-[#0066FF] px-2 py-1 text-[11px] font-semibold text-white uppercase">
              Preorder{discountPercent > 0 ? ` -${discountPercent}%` : ""}
            </span>
          )}
          {item.stock === 0 && !item.allow_preorder && (
            <span className="absolute top-2 left-2 z-10 bg-red-600 px-2 py-1 text-[11px] font-semibold text-white">
              Sold Out
            </span>
          )}
          <img
            src={item.img || "/img/pc2.png"}
            alt={item.title}
            className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-300"
          />
        </div>

        <h2 className="text-base font-normal text-neutral-900 uppercase truncate">
          {item.title}
        </h2>

        <div className="flex items-center gap-4 mt-2 font-retro text-base">
          {oldPrice > currentPrice && (
            <span className="text-neutral-400 line-through">{formatNaira(oldPrice)}</span>
          )}
          <span className="text-black font-medium">{formatNaira(currentPrice)}</span>
        </div>
      </Link>
    </div>
  );
}
