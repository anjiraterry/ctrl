"use client";

import React from "react";
import Link from "next/link";
import GlyphPortal from "@/components/ui/glyph-portal";

export default function CtrlPortalSection() {
  return (
    <div id="ctrl-portal" className="w-full overflow-x-clip">
      <GlyphPortal
        word="CTRL"
        scrollLength={2.2}
        interactive
        enterLabel="Step inside"
        fontFamily='"Arial Black", "Arial", sans-serif'
        fontWeight={900}
        style={{
          "--gp-paper": "#ffffff",
          "--gp-ink": "#141414",
          "--gp-field": "#0066ff",
          "--gp-foreground": "#ffffff",
        }}
        background={
          <div className="absolute inset-0">
            <img
              src="/img/grillz.jpeg"
              alt=""
              className="w-full h-full object-cover object-center"
            />
            <div className="absolute inset-0 bg-[#0066FF]/30 mix-blend-multiply" />
            <div className="absolute inset-0 bg-black/30" />
          </div>
        }
      >
        <div className="max-w-5xl mx-auto w-full space-y-5 sm:space-y-6 px-2 sm:px-0">
          <h2 className="font-retro text-2xl sm:text-5xl md:text-6xl uppercase leading-tight text-white">
            CTRL YOUR LIFE, YOUR LOOK, YOUR SPACE.
          </h2>
          <div className="flex flex-wrap gap-3 pt-1 sm:pt-2">
            <Link
              href="/products/all"
              className="bg-[#0066FF] hover:bg-[#0052CC] px-6 py-3 text-xs font-bold uppercase tracking-[0.16em] text-white transition-colors"
            >
              Discover
            </Link>
          </div>
        </div>
      </GlyphPortal>
    </div>
  );
}
