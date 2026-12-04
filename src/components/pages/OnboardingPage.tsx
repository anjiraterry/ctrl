"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useStore } from "@/context/StoreContext";
import { useAuth } from "@/hooks/useAuth";
import { useDeliveryZones } from "@/hooks/useDeliveryZones";
import { deliveryService, AddressSuggestion } from "@/services/deliveryService";
import { UserProfile } from "@/types";

const COUNTRIES = [
  "Nigeria",
  "United States",
  "Canada",
  "United Kingdom",
  "France",
  "Ghana",
  "Benin",
  "Cameroon",
  "Senegal",
  "Other",
];

const GENDER_OPTIONS = ["Male", "Female", "Others", "Prefer not to say"];
const DEFAULT_ABUJA_AREAS = [
  "Wuse",
  "Maitama",
  "Garki",
  "Asokoro",
  "Gwarinpa",
  "Jabi",
  "Utako",
  "Kubwa",
  "Lugbe",
  "Life Camp",
  "Gwagwalada",
  "Bwari",
  "Kuje",
  "Karu",
];

function OnboardingForm({ user }: { user: UserProfile }) {
  const router = useRouter();
  const { updateProfile, submitting } = useAuth();
  const { abujaAreas, stateZones } = useDeliveryZones();

  const [locationMode, setLocationMode] = useState<"abuja" | "outside">(
    (user.state || "").toLowerCase().includes("abuja") ||
      (user.city || "").toLowerCase().includes("abuja") ||
      !user.state
      ? "abuja"
      : "outside"
  );
  const [abujaArea, setAbujaArea] = useState(user.city && user.city !== "Abuja" ? user.city : "");
  const [username, setUsername] = useState(user.username || "");
  const [birthday, setBirthday] = useState(user.birthday || "");
  const [country, setCountry] = useState(user.country || "Nigeria");
  const [stateVal, setStateVal] = useState(user.state || "");
  const [city, setCity] = useState(user.city || "");
  const [postalCode, setPostalCode] = useState(user.postal_code || "");
  const [address, setAddress] = useState(user.address || "");
  const [gender, setGender] = useState(user.gender || "");
  const [marketPref, setMarketPref] = useState(Boolean(user.marketpref));
  const [addressSuggestions, setAddressSuggestions] = useState<AddressSuggestion[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  useEffect(() => {
    if (!showSuggestions || address.trim().length < 3) return;
    const timer = setTimeout(() => {
      deliveryService
        .searchAddress(address)
        .then((res) => setAddressSuggestions(res))
        .catch(() => setAddressSuggestions([]));
    }, 350);
    return () => clearTimeout(timer);
  }, [address, showSuggestions]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await updateProfile({
      username,
      birthday,
      country: locationMode === "abuja" ? "Nigeria" : country,
      state: locationMode === "abuja" ? "FCT Abuja" : stateVal,
      city: locationMode === "abuja" ? abujaArea || "Abuja" : city,
      postalCode,
      address,
      gender,
      marketPref,
    });
    if (ok) {
      router.push("/orders");
    }
  };

  return (
    <div className="max-w-xl mx-auto py-12 px-6">
      <div className="flex items-center justify-between mb-8">
        <h1 className="font-retro text-2xl">Complete Your Profile</h1>
        <Link href="/orders" className="text-xs underline text-neutral-500 hover:text-black">
          View Orders
        </Link>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5 bg-white border border-neutral-200 p-6">
        <div>
          <label className="block text-sm font-bold mb-1.5">What should we call you?</label>
          <input
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="Your name or handle"
            className="w-full px-3 py-2 border border-neutral-300 rounded focus:outline-none focus:border-[#0066FF]"
          />
        </div>

        <div>
          <label className="block text-sm font-bold mb-1.5">Birthday</label>
          <input
            type="date"
            value={birthday}
            onChange={(e) => setBirthday(e.target.value)}
            className="w-full px-3 py-2 border border-neutral-300 rounded focus:outline-none focus:border-[#0066FF]"
          />
        </div>

        <div>
          <label className="block text-sm font-bold mb-2">Where are you based?</label>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => {
                setLocationMode("abuja");
                setCountry("Nigeria");
                setStateVal("FCT Abuja");
              }}
              className={`p-3 text-xs font-bold border-2 transition-colors cursor-pointer ${
                locationMode === "abuja"
                  ? "bg-[#0066FF] border-[#0066FF] text-white"
                  : "border-neutral-300 text-neutral-700 hover:border-neutral-400"
              }`}
            >
              Based in Abuja
            </button>
            <button
              type="button"
              onClick={() => setLocationMode("outside")}
              className={`p-3 text-xs font-bold border-2 transition-colors cursor-pointer ${
                locationMode === "outside"
                  ? "bg-[#0066FF] border-[#0066FF] text-white"
                  : "border-neutral-300 text-neutral-700 hover:border-neutral-400"
              }`}
            >
              Based Outside Abuja
            </button>
          </div>
        </div>

        {locationMode === "abuja" ? (
          <div>
            <label className="block text-sm font-bold mb-1.5">Abuja Area / LGA</label>
            <select
              value={abujaArea}
              onChange={(e) => setAbujaArea(e.target.value)}
              className="w-full px-3 py-2 border border-neutral-300 rounded bg-white focus:outline-none focus:border-[#0066FF]"
            >
              <option value="">Select Area / LGA</option>
              {(abujaAreas.length > 0
                ? abujaAreas.map((z) => z.name)
                : DEFAULT_ABUJA_AREAS
              ).map((area) => (
                <option key={area} value={area}>
                  {area}
                </option>
              ))}
            </select>
          </div>
        ) : (
          <>
            <div>
              <label className="block text-sm font-bold mb-1.5">Country</label>
              <select
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                className="w-full px-3 py-2 border border-neutral-300 rounded bg-white focus:outline-none focus:border-[#0066FF]"
              >
                <option value="">Select Country</option>
                {COUNTRIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-bold mb-1.5">State / Region</label>
                {stateZones.length > 0 && country === "Nigeria" ? (
                  <select
                    value={stateVal}
                    onChange={(e) => setStateVal(e.target.value)}
                    className="w-full px-3 py-2 border border-neutral-300 rounded bg-white focus:outline-none focus:border-[#0066FF]"
                  >
                    <option value="">Select State</option>
                    {stateZones.map((z) => (
                      <option key={z.id} value={z.name}>
                        {z.name}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    value={stateVal}
                    onChange={(e) => setStateVal(e.target.value)}
                    placeholder="e.g. Lagos"
                    className="w-full px-3 py-2 border border-neutral-300 rounded focus:outline-none focus:border-[#0066FF]"
                  />
                )}
              </div>

              <div>
                <label className="block text-sm font-bold mb-1.5">City / Area</label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full px-3 py-2 border border-neutral-300 rounded focus:outline-none focus:border-[#0066FF]"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-bold mb-1.5">Postal Code</label>
              <input
                type="text"
                value={postalCode}
                onChange={(e) => setPostalCode(e.target.value)}
                className="w-full px-3 py-2 border border-neutral-300 rounded focus:outline-none focus:border-[#0066FF]"
              />
            </div>
          </>
        )}

        <div className="relative">
          <label className="block text-sm font-bold mb-1.5">Street / Delivery Address</label>
          <input
            type="text"
            value={address}
            onChange={(e) => {
              setAddress(e.target.value);
              setShowSuggestions(true);
            }}
            onFocus={() => setShowSuggestions(true)}
            placeholder="Start typing your street or area..."
            className="w-full px-3 py-2 border border-neutral-300 rounded focus:outline-none focus:border-[#0066FF]"
          />
          {showSuggestions && addressSuggestions.length > 0 && (
            <div className="absolute left-0 right-0 top-full z-20 bg-white border border-neutral-300 shadow-lg max-h-48 overflow-y-auto text-xs">
              {addressSuggestions.map((sug, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setAddress(sug.display_name);
                    if (sug.address?.city || sug.address?.town || sug.address?.suburb) {
                      setCity(
                        sug.address.city || sug.address.town || sug.address.suburb || ""
                      );
                    }
                    if (sug.address?.state) setStateVal(sug.address.state);
                    if (sug.address?.country) setCountry(sug.address.country);
                    setShowSuggestions(false);
                  }}
                  className="w-full text-left px-3 py-2 hover:bg-neutral-100 border-b border-neutral-100 last:border-b-0 cursor-pointer"
                >
                  {sug.display_name}
                </button>
              ))}
            </div>
          )}
        </div>

        <div>
          <label className="block text-sm font-bold mb-2">Gender</label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {GENDER_OPTIONS.map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setGender(option)}
                className={`p-2.5 text-xs font-bold border-2 transition-colors cursor-pointer ${
                  gender === option
                    ? "bg-[#0066FF] border-[#0066FF] text-white"
                    : "border-neutral-300 text-neutral-700 hover:border-neutral-400"
                }`}
              >
                {option}
              </button>
            ))}
          </div>
        </div>

        <label className="flex items-center gap-2.5 text-sm text-neutral-700 cursor-pointer">
          <input
            type="checkbox"
            checked={marketPref}
            onChange={(e) => setMarketPref(e.target.checked)}
            className="w-4 h-4 accent-[#0066FF]"
          />
          I’d like to receive emails on jewelry care and product drops
        </label>

        <button
          type="submit"
          disabled={submitting}
          className="w-full py-3 bg-[#0066FF] hover:bg-[#0052CC] disabled:bg-neutral-300 text-white font-bold text-lg rounded transition-colors cursor-pointer"
        >
          {submitting ? "Submitting..." : "Save Profile"}
        </button>
      </form>
    </div>
  );
}

export default function OnboardingPage() {
  const { user, authLoading, setIsAuthOpen } = useStore();

  if (authLoading) {
    return (
      <div className="max-w-lg mx-auto py-16 px-4 text-center text-sm text-neutral-500">
        Loading profile...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-lg mx-auto py-20 px-4 text-center space-y-4">
        <h1 className="font-retro text-2xl">Complete Your Profile</h1>
        <p className="text-sm text-neutral-600">
          Please log in or sign up to update your shipping and profile details.
        </p>
        <div className="flex justify-center gap-3">
          <button
            type="button"
            onClick={() => setIsAuthOpen(true)}
            className="px-6 py-2.5 bg-[#0066FF] hover:bg-[#0052CC] text-white font-semibold text-sm cursor-pointer"
          >
            LOGIN / SIGNUP
          </button>
          <Link
            href="/"
            className="px-6 py-2.5 border border-neutral-300 text-sm hover:bg-neutral-50"
          >
            Back Home
          </Link>
        </div>
      </div>
    );
  }

  return <OnboardingForm key={user.id} user={user} />;
}
