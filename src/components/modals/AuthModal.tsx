"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { X } from "lucide-react";
import { useStore } from "@/context/StoreContext";
import { useAuth } from "@/hooks/useAuth";
import { apiFetch } from "@/services/apiClient";

export default function AuthModal() {
  const router = useRouter();
  const { isAuthOpen, setIsAuthOpen, showToast } = useStore();
  const { login, signup, submitting, error, setError } = useAuth();

  const [isLogin, setIsLogin] = useState(false);
  const [isForgot, setIsForgot] = useState(false);
  const [forgotBusy, setForgotBusy] = useState(false);
  const [forgotMsg, setForgotMsg] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  if (!isAuthOpen) return null;

  const resetFields = () => {
    setName("");
    setEmail("");
    setPhone("");
    setPassword("");
    setConfirmPassword("");
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setForgotMsg(null);

    if (isForgot) {
      if (!email.trim() || !email.includes("@")) {
        setError("Please enter a valid email address.");
        return;
      }
      setForgotBusy(true);
      try {
        const res = await apiFetch<{ message: string }>("/api/auth/forgot-password", {
          method: "POST",
          body: JSON.stringify({ email: email.trim() }),
        });
        setForgotMsg(res.message);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to send reset link.");
      } finally {
        setForgotBusy(false);
      }
      return;
    }

    if (!email.trim() || !password) {
      setError("Email and password are required.");
      return;
    }

    if (!isLogin) {
      if (!name.trim()) {
        setError("Name is required.");
        return;
      }
      if (password.length < 6) {
        setError("Password must be at least 6 characters.");
        return;
      }
      if (password !== confirmPassword) {
        setError("Passwords must match.");
        return;
      }
    }

    const ok = isLogin
      ? await login(email, password)
      : await signup({ username: name, email, phone, password });

    if (!ok) return;

    setIsAuthOpen(false);
    resetFields();

    if (isLogin) {
      showToast("Welcome back!");
    } else {
      showToast("Account created! Viewing your orders.");
      router.push("/orders");
    }
  };

  return (
    <div
      className="fixed inset-0 z-[3000] bg-black/50 flex items-center justify-center p-4"
      onClick={() => setIsAuthOpen(false)}
    >
      <div
        className="bg-white w-full max-w-md p-8 relative shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={() => setIsAuthOpen(false)}
          className="absolute top-4 right-4 text-neutral-600 hover:text-black cursor-pointer"
          aria-label="Close modal"
        >
          <X className="w-6 h-6" />
        </button>

        <h2 className="text-2xl font-retro mb-6">
          {isForgot ? "Reset Password" : isLogin ? "Login" : "Signup"}
        </h2>

        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 text-sm">
            {error}
          </div>
        )}
        {forgotMsg && (
          <div className="mb-4 p-3 bg-green-50 border border-green-200 text-green-700 text-sm">
            {forgotMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {!isLogin && (
            <div>
              <label className="block text-sm mb-1">Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2 border border-neutral-300 rounded focus:outline-none focus:border-[#0066FF]"
              />
            </div>
          )}

          <div>
            <label className="block text-sm mb-1">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3 py-2 border border-neutral-300 rounded focus:outline-none focus:border-[#0066FF]"
            />
          </div>

          {!isLogin && (
            <div>
              <label className="block text-sm mb-1">Phone Number</label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3 py-2 border border-neutral-300 rounded focus:outline-none focus:border-[#0066FF]"
              />
            </div>
          )}

          {!isForgot && (
            <div>
              <label className="block text-sm mb-1">Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3 py-2 border border-neutral-300 rounded focus:outline-none focus:border-[#0066FF]"
              />
            </div>
          )}

          {!isForgot && !isLogin && (
            <div>
              <label className="block text-sm mb-1">Confirm Password</label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full px-3 py-2 border border-neutral-300 rounded focus:outline-none focus:border-[#0066FF]"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || forgotBusy}
            className="w-full py-3 bg-[#0066FF] hover:bg-[#0052CC] disabled:bg-neutral-300 text-white font-bold text-base rounded transition-colors cursor-pointer"
          >
            {submitting || forgotBusy
              ? "Please wait..."
              : isForgot
              ? "Send Reset Link"
              : isLogin
              ? "Login"
              : "Signup"}
          </button>
        </form>

        {isLogin && !isForgot && (
          <p className="mt-3 text-center text-xs">
            <button
              type="button"
              onClick={() => {
                setIsForgot(true);
                setError(null);
                setForgotMsg(null);
              }}
              className="text-neutral-600 hover:text-[#0066FF] hover:underline cursor-pointer"
            >
              Forgot your password?
            </button>
          </p>
        )}

        <p className="mt-4 text-center text-sm text-neutral-600">
          {isForgot
            ? "Remembered your password? "
            : isLogin
            ? "Don't have an account? "
            : "Already have an account? "}
          <button
            type="button"
            onClick={() => {
              if (isForgot) {
                setIsForgot(false);
                setIsLogin(true);
              } else {
                setIsLogin(!isLogin);
              }
              setError(null);
              setForgotMsg(null);
            }}
            className="text-[#0066FF] font-semibold hover:underline cursor-pointer"
          >
            {isForgot ? "Back to Login" : isLogin ? "Signup here" : "Login here"}
          </button>
        </p>
      </div>
    </div>
  );
}
