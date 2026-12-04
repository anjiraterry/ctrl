"use client";

import React, { useState } from "react";
import { useFaqs } from "@/hooks/useFaqs";
import PageShell from "@/components/layout/PageShell";
import RetroLoader from "@/components/ui/RetroLoader";

export default function FaqPage() {
  const { categories, loading, error } = useFaqs();
  const [selectedTab, setSelectedTab] = useState(0);
  const [openId, setOpenId] = useState<number | null>(null);

  const safeTab = selectedTab < categories.length ? selectedTab : 0;
  const activeItems = categories[safeTab]?.items ?? [];

  return (
    <PageShell title="How can we help you today?" narrow>
      <div className="text-center mb-8">
        {categories.length > 0 && (
          <div className="flex flex-wrap justify-center gap-6 border-b border-black/15 pb-3">
            {categories.map((cat, idx) => (
              <button
                key={cat.label}
                onClick={() => {
                  setSelectedTab(idx);
                  setOpenId(cat.items[0]?.id ?? null);
                }}
                className={`text-sm font-medium pb-2 transition-colors ${
                  safeTab === idx
                    ? "border-b-2 border-black text-black"
                    : "text-black/50 hover:text-black"
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {loading ? (
        <RetroLoader label="LOADING_FAQS" />
      ) : error ? (
        <div className="text-center py-12 text-sm text-red-600">{error}</div>
      ) : activeItems.length === 0 ? (
        <div className="text-center py-12 text-sm text-black/50">
          No FAQs published yet.
        </div>
      ) : (
        <div className="space-y-3">
          {activeItems.map((item) => {
            const isOpen = openId === item.id;
            return (
              <div
                key={item.id}
                className="border border-black/15 bg-white transition-colors"
              >
                <button
                  onClick={() => setOpenId(isOpen ? null : item.id)}
                  className="w-full flex items-center justify-between px-5 py-4 text-left font-medium text-sm md:text-base"
                >
                  <span>{item.title}</span>
                  <span className="text-xl leading-none ml-4">
                    {isOpen ? "−" : "+"}
                  </span>
                </button>
                {isOpen && (
                  <div className="px-5 pb-5 text-sm text-black/75 leading-relaxed border-t border-black/10 pt-3">
                    {item.content}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </PageShell>
  );
}
