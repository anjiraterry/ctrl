"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import PageShell from "@/components/layout/PageShell";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Application error:", error);
  }, [error]);

  return (
    <PageShell title="Something Went Wrong" narrow>
      <div className="border border-neutral-200 bg-white p-8 text-center space-y-5">
        <p className="text-sm text-neutral-600">
          An unexpected error occurred while loading this page. Please try again.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={reset}
            className="px-5 py-2.5 bg-[#0066FF] hover:bg-[#0052CC] text-white text-xs font-retro uppercase tracking-wider cursor-pointer"
          >
            Try Again
          </button>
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
