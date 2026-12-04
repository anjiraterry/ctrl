"use client";

import React from "react";

interface StatusBadgeProps {
  status: string;
  className?: string;
}

const STATUS_STYLES: Record<string, string> = {
  delivered: "bg-emerald-50 text-emerald-700 border-emerald-200",
  paid: "bg-emerald-50 text-emerald-700 border-emerald-200",
  paid_oversold: "bg-red-50 text-red-700 border-red-200",
  refunded: "bg-neutral-100 text-neutral-700 border-neutral-300",
  shipped: "bg-blue-50 text-[#0066FF] border-blue-200",
  processing: "bg-amber-50 text-amber-700 border-amber-200",
  pending: "bg-neutral-100 text-neutral-700 border-neutral-300",
  cancelled: "bg-red-50 text-red-700 border-red-200",
  failed: "bg-red-50 text-red-700 border-red-200",
};

export default function StatusBadge({ status, className = "" }: StatusBadgeProps) {
  const key = (status || "pending").trim().toLowerCase();
  const style = STATUS_STYLES[key] ?? "bg-neutral-100 text-neutral-700 border-neutral-300";

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 text-[11px] font-mono uppercase tracking-wider border ${style} ${className}`}
    >
      {status}
    </span>
  );
}
