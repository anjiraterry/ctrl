"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import PageShell from "@/components/layout/PageShell";
import RetroLoader from "@/components/ui/RetroLoader";
import Button from "@/components/ui/Button";
import { useUser } from "@/hooks/useUser";
import { useStore } from "@/context/StoreContext";
import { apiFetch } from "@/services/apiClient";
import { UserProfile } from "@/types";

export default function ProfilePage() {
  const { user, authLoading, updateProfile, updating } = useUser();
  const { setIsAuthOpen, logout, showToast } = useStore();

  if (authLoading) {
    return (
      <PageShell title="Profile Settings" narrow>
        <RetroLoader label="LOADING_PROFILE" />
      </PageShell>
    );
  }

  if (!user) {
    return (
      <PageShell title="Profile Settings" narrow>
        <div className="text-center py-12 space-y-4">
          <p className="text-sm text-neutral-600">
            Sign in to manage your delivery address, contact number, notifications, and password.
          </p>
          <Button variant="primary" onClick={() => setIsAuthOpen(true)}>
            LOGIN / SIGNUP
          </Button>
        </div>
      </PageShell>
    );
  }

  return (
    <ProfileForm
      key={user.id}
      user={user}
      updateProfile={updateProfile}
      updating={updating}
      onDeleted={async () => {
        await logout();
        showToast("Account deleted.");
      }}
    />
  );
}

function ProfileForm({
  user,
  updateProfile,
  updating,
  onDeleted,
}: {
  user: UserProfile;
  updateProfile: (payload: Record<string, unknown>) => Promise<boolean>;
  updating: boolean;
  onDeleted: () => Promise<void>;
}) {
  const router = useRouter();
  const [phone, setPhone] = useState(user.phone_number || "");
  const [address, setAddress] = useState(user.address || "");
  const [city, setCity] = useState(user.city || "");
  const [stateVal, setStateVal] = useState(user.state || "");
  const [country, setCountry] = useState(user.country || "Nigeria");
  const [postalCode, setPostalCode] = useState(user.postal_code || "");
  const [marketPref, setMarketPref] = useState(Boolean(user.marketpref ?? true));
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [message, setMessage] = useState<{ text: string; isError?: boolean } | null>(null);
  const [resendingVerification, setResendingVerification] = useState(false);
  const [deletePassword, setDeletePassword] = useState("");
  const [deleting, setDeleting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    const payload: Record<string, unknown> = {
      phone_number: phone,
      address,
      city,
      state: stateVal,
      country,
      postal_code: postalCode,
      marketpref: marketPref,
    };
    if (newPassword.trim()) {
      if (!currentPassword) {
        setMessage({
          text: "Please enter your current password to change your password.",
          isError: true,
        });
        return;
      }
      payload.currentPassword = currentPassword;
      payload.password = newPassword.trim();
    }
    const ok = await updateProfile(payload);
    if (ok) {
      setCurrentPassword("");
      setNewPassword("");
      setMessage({ text: "Profile settings saved." });
    } else {
      setMessage({ text: "Could not save profile settings. Check your inputs and try again.", isError: true });
    }
  };

  const handleResendVerification = async () => {
    setResendingVerification(true);
    setMessage(null);
    try {
      const res = await apiFetch<{ message: string }>("/api/auth/resend-verification", {
        method: "POST",
      });
      setMessage({ text: res.message });
    } catch (err) {
      setMessage({
        text: err instanceof Error ? err.message : "Failed to send verification email",
        isError: true,
      });
    } finally {
      setResendingVerification(false);
    }
  };

  return (
    <PageShell title="Profile Settings" narrow>
      <div className="mb-6 border border-neutral-200 bg-neutral-50 px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div>
          <span className="font-mono uppercase text-neutral-500 mr-2">Email:</span>
          <span className="font-semibold text-black">{user.email}</span>
          {user.email_verified ? (
            <span className="ml-2 px-2 py-0.5 bg-green-100 text-green-800 font-mono uppercase">
              Verified
            </span>
          ) : (
            <span className="ml-2 px-2 py-0.5 bg-amber-100 text-amber-800 font-mono uppercase">
              Unverified
            </span>
          )}
        </div>
        {!user.email_verified && (
          <button
            type="button"
            disabled={resendingVerification}
            onClick={handleResendVerification}
            className="px-3 py-1.5 bg-[#0066FF] hover:bg-[#0052CC] disabled:bg-neutral-300 text-white font-semibold uppercase cursor-pointer"
          >
            {resendingVerification ? "Sending..." : "Resend Verification Email"}
          </button>
        )}
      </div>

      <form
        onSubmit={handleSubmit}
        className="border border-neutral-200 bg-white p-6 space-y-5 text-sm"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-mono uppercase text-neutral-600 mb-1">
              Contact Phone
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+234..."
              className="w-full border border-neutral-300 px-3 py-2 outline-none focus:border-black"
            />
          </div>
          <div>
            <label className="block text-xs font-mono uppercase text-neutral-600 mb-1">
              Country
            </label>
            <input
              type="text"
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              className="w-full border border-neutral-300 px-3 py-2 outline-none focus:border-black"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-mono uppercase text-neutral-600 mb-1">
            Delivery Address
          </label>
          <input
            type="text"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="Street address"
            className="w-full border border-neutral-300 px-3 py-2 outline-none focus:border-black"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-mono uppercase text-neutral-600 mb-1">
              City
            </label>
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="w-full border border-neutral-300 px-3 py-2 outline-none focus:border-black"
            />
          </div>
          <div>
            <label className="block text-xs font-mono uppercase text-neutral-600 mb-1">
              State
            </label>
            <input
              type="text"
              value={stateVal}
              onChange={(e) => setStateVal(e.target.value)}
              className="w-full border border-neutral-300 px-3 py-2 outline-none focus:border-black"
            />
          </div>
          <div>
            <label className="block text-xs font-mono uppercase text-neutral-600 mb-1">
              Postal Code
            </label>
            <input
              type="text"
              value={postalCode}
              onChange={(e) => setPostalCode(e.target.value)}
              className="w-full border border-neutral-300 px-3 py-2 outline-none focus:border-black"
            />
          </div>
        </div>

        <div className="border-t border-neutral-200 pt-4 space-y-3">
          <div>
            <label className="block text-xs font-mono uppercase text-neutral-600 mb-1">
              Current Password (required only if changing password)
            </label>
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full border border-neutral-300 px-3 py-2 outline-none focus:border-black"
            />
          </div>
          <div>
            <label className="block text-xs font-mono uppercase text-neutral-600 mb-1">
              New Password (leave blank to keep current)
            </label>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full border border-neutral-300 px-3 py-2 outline-none focus:border-black"
            />
          </div>
        </div>

        <label className="flex items-center gap-2 cursor-pointer text-neutral-700">
          <input
            type="checkbox"
            checked={marketPref}
            onChange={(e) => setMarketPref(e.target.checked)}
            className="accent-black w-4 h-4"
          />
          Receive email notifications for order updates &amp; drops
        </label>

        {message && (
          <p className={`text-xs font-mono ${message.isError ? "text-red-600" : "text-[#0066FF]"}`}>
            {message.text}
          </p>
        )}

        <Button type="submit" variant="primary" disabled={updating}>
          {updating ? "SAVING..." : "SAVE SETTINGS"}
        </Button>
      </form>

      <div className="mt-8 border border-red-200 bg-red-50/40 p-6 space-y-3 text-sm">
        <div className="font-retro text-xs uppercase text-red-700">Danger Zone</div>
        <p className="text-xs text-neutral-600">
          Deleting your account permanently removes your profile, saved cart, and likes. Past order records are anonymized.
        </p>
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
          <input
            type="password"
            value={deletePassword}
            onChange={(e) => setDeletePassword(e.target.value)}
            placeholder="Enter password to confirm"
            aria-label="Confirm password to delete account"
            className="border border-red-300 bg-white px-3 py-2 text-xs outline-none focus:border-red-600 sm:w-64"
          />
          <button
            type="button"
            disabled={deleting}
            onClick={async () => {
              if (!deletePassword) {
                setMessage({
                  text: "Please enter your password in the Danger Zone to delete your account.",
                  isError: true,
                });
                return;
              }
              if (!window.confirm("Are you sure you want to permanently delete your account?")) {
                return;
              }
              setDeleting(true);
              try {
                await apiFetch("/api/users/profile", {
                  method: "DELETE",
                  body: JSON.stringify({ password: deletePassword }),
                });
                await onDeleted();
                router.push("/");
              } catch (err) {
                setMessage({
                  text: err instanceof Error ? err.message : "Failed to delete account",
                  isError: true,
                });
              } finally {
                setDeleting(false);
              }
            }}
            className="px-4 py-2 border border-red-600 text-red-600 hover:bg-red-600 hover:text-white text-xs font-semibold uppercase cursor-pointer transition-colors"
          >
            {deleting ? "DELETING..." : "DELETE ACCOUNT"}
          </button>
        </div>
      </div>
    </PageShell>
  );
}
