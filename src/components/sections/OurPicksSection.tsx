"use client";

import React from "react";
import Link from "next/link";
import SkateDeckRail, { SkateDeck } from "@/components/ui/skate-deck-rail";
import { Product } from "@/types";
import { formatNaira } from "@/lib/price";

export default function OurPicksSection({ products }: { products: Product[] }) {
  const picked = products.filter((p) => Boolean(p.is_featured));

  if (picked.length === 0) {
    return (
      <section
        id="our-picks"
        className="border-t border-neutral-100 bg-white text-neutral-900 py-14"
      >
        <div className="px-7 sm:px-10 lg:px-[52px] flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="flex flex-col items-start gap-1.5">
            <h2 className="font-retro text-balance text-2xl md:text-3xl tracking-tight">
              OUR PICKS
            </h2>
            <p className="text-[11px] font-mono uppercase tracking-[0.28em] text-[#0066FF]">
              CURATED ROTATION
            </p>
            <p className="text-sm text-neutral-500 mt-2">
              No products have been tagged as Our Picks yet.
            </p>
          </div>
          <Link
            href="/products/all"
            className="inline-flex items-center gap-2 border border-neutral-900 bg-transparent text-neutral-900 hover:bg-[#0066FF] hover:border-[#0066FF] hover:text-white px-6 py-2.5 text-sm font-semibold uppercase tracking-[0.14em] transition-colors self-start sm:self-auto"
          >
            Shop All Picks
          </Link>
        </div>
      </section>
    );
  }

  const deckItems: SkateDeck[] = picked.map((p) => ({
    id: p.id,
    name: p.title,
    series: "PR3SSCTRL PICK",
    tag: formatNaira(p.price),
    description:
      p.description ||
      "Hand-picked by PR3SSCTRL—crafted to elevate your everyday rotation.",
    image: p.img || "/img/pc2.png",
    href: `/product/${p.id}`,
  }));

  return (
    <div id="our-picks" className="border-t border-neutral-100">
      <SkateDeckRail
        items={deckItems}
        eyebrow="CURATED ROTATION"
        heading="OUR PICKS"
        caption="Scroll through our picks or click a piece to view details."
        autoplay
        action={
          <Link
            href="/products/all"
            className="inline-flex items-center gap-2 border border-neutral-900 bg-transparent text-neutral-900 hover:bg-[#0066FF] hover:border-[#0066FF] hover:text-white px-6 py-2.5 text-sm font-semibold uppercase tracking-[0.14em] transition-colors"
          >
            Shop All Picks
          </Link>
        }
      />
    </div>
  );
}
