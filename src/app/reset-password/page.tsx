"use client";

import React, { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import PageShell from "@/components/layout/PageShell";
import { apiFetch } from "@/services/apiClient";

function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!token) {
      setError("Missing password reset token.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    if (password !== confirm) {
      setError("Passwords must match.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiFetch<{ message: string }>("/api/auth/reset-password", {
        method: "POST",
        body: JSON.stringify({ token, password }),
      });
      setSuccess(res.message);
      setTimeout(() => router.push("/"), 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to reset password.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="border border-neutral-200 bg-white p-6 space-y-4 text-sm">
      {error && (
        <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs">{error}</div>
      )}
      {success && (
        <div className="p-3 bg-green-50 border border-green-200 text-green-700 text-xs">{success}</div>
      )}
      <div>
        <label className="block text-xs font-mono uppercase text-neutral-600 mb-1">
          New Password
        </label>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full border border-neutral-300 px-3 py-2 outline-none focus:border-black"
          required
        />
      </div>
      <div>
        <label className="block text-xs font-mono uppercase text-neutral-600 mb-1">
          Confirm New Password
        </label>
        <input
          type="password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          className="w-full border border-neutral-300 px-3 py-2 outline-none focus:border-black"
          required
        />
      </div>
      <button
        type="submit"
        disabled={submitting}
        className="w-full py-3 bg-[#0066FF] hover:bg-[#0052CC] disabled:bg-neutral-300 text-white font-semibold text-sm cursor-pointer"
      >
        {submitting ? "UPDATING..." : "RESET PASSWORD"}
      </button>
    </form>
  );
}

export default function ResetPasswordPage() {
  return (
    <PageShell title="Reset Password" narrow>
      <Suspense fallback={<p className="text-sm text-neutral-500">Loading...</p>}>
        <ResetPasswordForm />
      </Suspense>
    </PageShell>
  );
}
