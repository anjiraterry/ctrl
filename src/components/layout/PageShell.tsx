"use client";

import React from "react";

interface PageShellProps {
  title: string;
  subtitle?: string;
  narrow?: boolean;
  children: React.ReactNode;
}

export default function PageShell({
  title,
  subtitle,
  narrow = false,
  children,
}: PageShellProps) {
  return (
    <div
      className={`w-full mx-auto min-h-[calc(100svh-76px)] sm:min-h-[calc(100svh-90px)] px-4 sm:px-6 lg:px-10 py-10 ${
        narrow ? "max-w-4xl" : "max-w-[1600px]"
      }`}
    >
      <div className="text-center mb-8">
        <h1 className="font-retro text-2xl md:text-3xl tracking-[2px] uppercase">
          {title}
        </h1>
        {subtitle && (
          <p className="text-sm text-neutral-500 mt-2">{subtitle}</p>
        )}
      </div>
      {children}
    </div>
  );
}
