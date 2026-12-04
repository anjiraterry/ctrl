"use client";

import React from "react";

interface RetroLoaderProps {
  label?: string;
  fullScreen?: boolean;
  className?: string;
}

export default function RetroLoader({
  label = "LOADING",
  fullScreen = false,
  className = "",
}: RetroLoaderProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex flex-col items-center justify-center gap-2.5 select-none ${
        fullScreen ? "min-h-[60vh] w-full" : "py-12 w-full"
      } ${className}`}
    >
      <div className="flex items-center gap-1">
        {[0, 1, 2, 3].map((i) => (
          <span
            key={i}
            className="h-2 w-2 bg-black animate-pulse"
            style={{
              animationDelay: `${i * 140}ms`,
              animationDuration: "800ms",
            }}
          />
        ))}
      </div>
      <div className="font-mono text-[11px] tracking-[2px] uppercase text-black/70">
        {label}
      </div>
    </div>
  );
}
