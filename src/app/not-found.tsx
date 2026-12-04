import React from "react";
import Link from "next/link";
import PageShell from "@/components/layout/PageShell";

export default function NotFoundPage() {
  return (
    <PageShell title="Page Not Found" narrow>
      <div className="border border-neutral-200 bg-white p-8 text-center space-y-5">
        <p className="font-retro text-3xl text-[#0066FF]">404</p>
        <p className="text-sm text-neutral-600">
          The page or piece you&apos;re looking for could not be found.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/products/all"
            className="px-5 py-2.5 bg-[#0066FF] hover:bg-[#0052CC] text-white text-xs font-retro uppercase tracking-wider"
          >
            Browse Catalog
          </Link>
          <Link
            href="/"
            className="px-5 py-2.5 border border-neutral-300 hover:border-black text-xs font-retro uppercase tracking-wider"
          >
            Back Home
          </Link>
        </div>
      </div>
    </PageShell>
  );
}
