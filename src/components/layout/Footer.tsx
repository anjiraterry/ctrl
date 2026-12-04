"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

export default function Footer() {
  const pathname = usePathname();
  if (
    pathname === "/onboarding" ||
    pathname.startsWith("/dashboard") ||
    pathname.startsWith("/admin")
  ) {
    return null;
  }

  return (
    <footer className="px-3 sm:px-4 lg:px-5 pb-10 pt-14 md:pt-16 border-t border-neutral-100 bg-white">
      <div className="w-full">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 md:gap-10">
        <div className="flex flex-col gap-2.5 text-base text-neutral-700">
          <p className="text-lg font-semibold text-neutral-900 mb-1">Categories</p>
          <Link href="/jewelry" className="hover:text-[#0066FF]">Jewelry</Link>
          <Link href="/clothes" className="hover:text-[#0066FF]">Clothes</Link>
          <Link href="/decor" className="hover:text-[#0066FF]">Decor</Link>
          <Link href="/accessories" className="hover:text-[#0066FF]">Accessories</Link>
          <Link href="/essentials" className="hover:text-[#0066FF]">Essentials</Link>
          <Link href="/artifacts" className="hover:text-[#0066FF]">Artifacts</Link>
          <Link href="/products/all" className="hover:text-[#0066FF]">All Products</Link>
        </div>

        <div className="flex flex-col gap-2.5 text-base text-neutral-700">
          <p className="text-lg font-semibold text-neutral-900 mb-1">Links</p>
          <Link href="/orders" className="hover:text-[#0066FF]">Track Orders</Link>
          <Link href="/wishlist" className="hover:text-[#0066FF]">Liked Items</Link>
          <Link href="/faq" className="hover:text-[#0066FF]">FAQ</Link>
          <Link href="/profile" className="hover:text-[#0066FF]">My Profile</Link>
          <Link href="/shipping" className="hover:text-[#0066FF]">Shipping &amp; Delivery</Link>
          <Link href="/returns" className="hover:text-[#0066FF]">Returns &amp; Refunds</Link>
          <Link href="/privacy" className="hover:text-[#0066FF]">Privacy Policy</Link>
          <Link href="/terms" className="hover:text-[#0066FF]">Terms &amp; Conditions</Link>
        </div>

        <div className="col-span-2 md:col-span-2 flex flex-col gap-3 text-base text-neutral-700">
          <p className="text-xl font-semibold text-neutral-900">
            Steel the <span className="text-[#0066FF] font-semibold">Moment</span>
          </p>
          <p className="leading-relaxed">
            At pr3ssctrl, we know that the right accessories can transform your look. Our
            carefully curated collection offers a range of stylish pieces to elevate your
            everyday outfits. Discover jewelry that enhances your style and helps you feel
            your best.
          </p>
        </div>
      </div>

      <div className="mt-12 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-5">
          <span className="text-[#0066FF] font-bold text-2xl font-retro">PR3SSCTRL</span>
          <span className="text-sm text-neutral-600">
            © {new Date().getFullYear()} PR3SSCTRL. All Rights Reserved.
          </span>
        </div>
      </div>
      </div>
    </footer>
  );
}
