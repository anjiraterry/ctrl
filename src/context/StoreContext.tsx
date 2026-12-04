"use client";

import React, { useEffect } from "react";
import { useAppStore } from "@/store/useAppStore";

export type { CheckoutRequest } from "@/store/useAppStore";

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const bootstrap = useAppStore((s) => s.bootstrap);
  const toast = useAppStore((s) => s.toast);

  useEffect(() => {
    void bootstrap();
  }, [bootstrap]);

  return (
    <>
      {children}
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-[4000] px-5 py-3 text-sm font-bold shadow-lg border transition-all ${
            toast.type === "error"
              ? "bg-red-600 text-white border-red-700"
              : "bg-[#0066FF] text-white border-[#0052CC]"
          }`}
        >
          {toast.message}
        </div>
      )}
    </>
  );
}

export function useStore() {
  return useAppStore();
}
