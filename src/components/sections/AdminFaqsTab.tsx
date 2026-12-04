"use client";

import React, { useEffect, useState } from "react";
import { useStore } from "@/context/StoreContext";
import { adminService } from "@/services/adminService";
import { FaqItem } from "@/types";
import Button from "@/components/ui/Button";
import RetroLoader from "@/components/ui/RetroLoader";

export default function AdminFaqsTab() {
  const { showToast } = useStore();
  const [faqs, setFaqs] = useState<FaqItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState("General");
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [sortOrder, setSortOrder] = useState("0");
  const [saving, setSaving] = useState(false);

  const loadFaqs = async () => {
    try {
      const res = await adminService.getFaqs();
      setFaqs(res.faqs ?? []);
    } catch {
      setFaqs([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    adminService
      .getFaqs()
      .then((res) => {
        if (active) setFaqs(res.faqs ?? []);
      })
      .catch(() => {
        if (active) setFaqs([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;
    setSaving(true);
    try {
      await adminService.createFaq({
        category: category.trim() || "General",
        title: title.trim(),
        content: content.trim(),
        sort_order: Number(sortOrder) || 0,
      });
      setTitle("");
      setContent("");
      setSortOrder("0");
      showToast("FAQ added");
      await loadFaqs();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to add FAQ", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await adminService.deleteFaq(id);
      showToast("FAQ deleted");
      await loadFaqs();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to delete FAQ", "error");
    }
  };

  return (
    <div className="space-y-6">
      <h2 className="font-retro text-xl">Manage FAQs</h2>

      <form
        onSubmit={handleCreate}
        className="border border-neutral-200 bg-white p-5 space-y-4 text-sm"
      >
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            type="text"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            placeholder="Category (e.g. General, Payments)"
            className="border border-neutral-300 px-3 py-2 outline-none focus:border-black"
          />
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Question"
            required
            className="border border-neutral-300 px-3 py-2 outline-none focus:border-black sm:col-span-2"
          />
        </div>
        <textarea
          rows={3}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Answer"
          required
          className="w-full border border-neutral-300 px-3 py-2 outline-none focus:border-black"
        />
        <div className="flex items-center justify-between gap-3">
          <input
            type="number"
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value)}
            placeholder="Sort order"
            className="w-28 border border-neutral-300 px-3 py-2 outline-none focus:border-black"
          />
          <Button type="submit" variant="primary" disabled={saving}>
            {saving ? "SAVING..." : "ADD FAQ"}
          </Button>
        </div>
      </form>

      {loading ? (
        <RetroLoader label="LOADING_FAQS" />
      ) : faqs.length === 0 ? (
        <p className="text-sm text-neutral-500 py-8">No FAQs added yet.</p>
      ) : (
        <div className="space-y-3">
          {faqs.map((faq) => (
            <div
              key={faq.id}
              className="border border-neutral-200 bg-white p-4 flex items-start justify-between gap-4 text-sm"
            >
              <div>
                <span className="text-[11px] font-mono uppercase text-[#0066FF]">
                  {faq.category}
                </span>
                <h3 className="font-semibold text-black mt-0.5">{faq.title}</h3>
                <p className="text-neutral-600 text-xs mt-1">{faq.content}</p>
              </div>
              <Button
                variant="danger"
                size="sm"
                onClick={() => handleDelete(faq.id)}
              >
                Delete
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
