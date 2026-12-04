"use client";

import React, { useState } from "react";
import { useStore } from "@/context/StoreContext";
import { apiFetch } from "@/services/apiClient";

export default function Contact() {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const { showToast } = useStore();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      showToast("Please enter your name", "error");
      return;
    }
    if (!phone.trim()) {
      showToast("Please enter your phone number", "error");
      return;
    }
    if (!message.trim()) {
      showToast("Please enter a message", "error");
      return;
    }

    setSending(true);
    try {
      await apiFetch("/api/contact", {
        method: "POST",
        body: JSON.stringify({
          name: name.trim(),
          phone: phone.trim(),
          message: message.trim(),
        }),
      });
      showToast("Message sent! We'll be in touch soon.");
      setName("");
      setPhone("");
      setMessage("");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to send message.", "error");
    } finally {
      setSending(false);
    }
  };

  return (
    <section className="bg-[#0066FF] min-h-[54svh] py-16 sm:py-20 md:py-24 px-4 sm:px-6 lg:px-10 flex items-center">
      <div className="w-full max-w-[1600px] mx-auto grid grid-cols-1 md:grid-cols-4 gap-8 md:gap-10 items-start">
        <div className="md:col-span-2 space-y-3">
          <h2 className="font-retro text-white text-xl sm:text-2xl md:text-3xl tracking-wide">
            BE IN TOUCH WITH US:
          </h2>
          <p className="text-white/90 text-sm sm:text-base leading-relaxed max-w-md">
            Questions, custom orders, or collaborations — drop us a line and we&apos;ll get back to you.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="md:col-span-2 w-full flex flex-col gap-3.5"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your name"
              aria-label="Your name"
              className="px-4 py-3.5 w-full bg-white text-black placeholder:text-neutral-500 focus:outline-none text-sm"
            />
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Phone number"
              aria-label="Phone number"
              className="px-4 py-3.5 w-full bg-white text-black placeholder:text-neutral-500 focus:outline-none text-sm"
            />
          </div>
          <textarea
            rows={5}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Your message..."
            aria-label="Your message"
            className="px-4 py-3.5 w-full bg-white text-black placeholder:text-neutral-500 focus:outline-none text-sm resize-none"
          />
          <div className="flex justify-end pt-1">
            <button
              type="submit"
              disabled={sending}
              className="w-full sm:w-auto px-7 py-3.5 bg-neutral-900 hover:bg-black disabled:bg-neutral-700 text-white font-retro text-xs sm:text-sm tracking-wider cursor-pointer whitespace-nowrap transition-colors"
            >
              {sending ? "SENDING..." : "SEND MESSAGE"}
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}
