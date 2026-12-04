"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { X } from "lucide-react";
import { CheckoutRequest, useStore } from "@/context/StoreContext";
import { useCoupon } from "@/hooks/useCoupon";
import { useDeliveryZones } from "@/hooks/useDeliveryZones";
import { useProducts } from "@/hooks/useProducts";
import { deliveryService, AddressSuggestion } from "@/services/deliveryService";
import { orderService } from "@/services/orderService";
import { UserProfile } from "@/types";
import {
  formatNaira,
  getDeliveryFee,
  getEffectiveProductPrice,
  isDeliveryZoneCompatible,
} from "@/lib/price";
import {
  FlutterwavePaymentResponse,
  loadFlutterwaveScript,
} from "@/lib/flutterwave-client";

const CHECKOUT_INFO_KEY = "pr3ssctrl_checkout_info";
const GUEST_ORDERS_KEY = "pr3ssctrl_guest_orders";

function saveGuestOrderToken(orderId: string, token?: string) {
  if (!token) return;
  try {
    const raw = localStorage.getItem(GUEST_ORDERS_KEY);
    const existing: Array<{ orderId: string; token: string }> = raw ? JSON.parse(raw) : [];
    const filtered = Array.isArray(existing)
      ? existing.filter((e) => e && typeof e === "object" && e.orderId !== orderId)
      : [];
    const next = [{ orderId, token }, ...filtered];
    localStorage.setItem(GUEST_ORDERS_KEY, JSON.stringify(next.slice(0, 30)));
  } catch {
    // ignore storage errors
  }
}

function getInitialField(userValue: string | null | undefined, savedKey: string, fallback = "") {
  if (userValue) return userValue;
  if (typeof window === "undefined") return fallback;
  try {
    const savedRaw = localStorage.getItem(CHECKOUT_INFO_KEY);
    const saved = savedRaw ? JSON.parse(savedRaw) : {};
    return saved[savedKey] || fallback;
  } catch {
    return fallback;
  }
}

export default function CheckoutModal() {
  const { user, checkoutRequest, closeCheckout } = useStore();
  if (!checkoutRequest) return null;
  return (
    <CheckoutForm
      user={user}
      checkoutRequest={checkoutRequest}
      closeCheckout={closeCheckout}
    />
  );
}

function CheckoutForm({
  user,
  checkoutRequest,
  closeCheckout,
}: {
  user: UserProfile | null;
  checkoutRequest: CheckoutRequest;
  closeCheckout: () => void;
}) {
  const router = useRouter();
  const { clearCart, refreshCart, showToast } = useStore();

  const [name, setName] = useState(() => getInitialField(user?.username, "name"));
  const [email, setEmail] = useState(() => getInitialField(user?.email, "email"));
  const [phone, setPhone] = useState(() => getInitialField(user?.phone_number, "phone"));
  const [address, setAddress] = useState(() => getInitialField(user?.address, "address"));
  const [city, setCity] = useState(() => getInitialField(user?.city, "city"));
  const [stateVal, setStateVal] = useState(() => getInitialField(user?.state, "stateVal"));
  const [country, setCountry] = useState(() => getInitialField(user?.country, "country", "Nigeria"));
  const { zones, abujaAreas, stateZones, internationalZones } = useDeliveryZones();
  const needsProductLookup = checkoutRequest.items.some(
    (item) => typeof item.unitPrice !== "number"
  );
  const { products } = useProducts(needsProductLookup);
  const [selectedZoneId, setSelectedZoneId] = useState<string>("");
  const [addressSuggestions, setAddressSuggestions] = useState<AddressSuggestion[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  useEffect(() => {
    if (!showSuggestions || address.trim().length < 3) {
      return;
    }
    const timer = setTimeout(() => {
      deliveryService
        .searchAddress(address)
        .then((res) => setAddressSuggestions(res))
        .catch(() => setAddressSuggestions([]));
    }, 350);
    return () => clearTimeout(timer);
  }, [address, showSuggestions]);

  const addressInput = { state: stateVal, country, city };
  const compatibleAbujaAreas = abujaAreas.filter((z) =>
    isDeliveryZoneCompatible(z.zone_type, addressInput)
  );
  const compatibleStateZones = stateZones.filter((z) =>
    isDeliveryZoneCompatible(z.zone_type, addressInput)
  );
  const compatibleInternationalZones = internationalZones.filter((z) =>
    isDeliveryZoneCompatible(z.zone_type, addressInput)
  );
  const selectedZone =
    zones.find(
      (z) =>
        String(z.id) === selectedZoneId &&
        isDeliveryZoneCompatible(z.zone_type, addressInput)
    ) ?? null;
  const hasCompatibleZones =
    compatibleAbujaAreas.length +
      compatibleStateZones.length +
      compatibleInternationalZones.length >
    0;
  const {
    couponInput,
    setCouponInput,
    appliedCoupon,
    checkingCoupon,
    applyCoupon: handleApplyCoupon,
    removeCoupon,
  } = useCoupon();
  const [submitting, setSubmitting] = useState(false);
  const activeOrderRef = useRef<{
    signature: string;
    orderId: string;
    guestToken?: string;
  } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !phone.trim() || !address.trim() || !city.trim() || !country.trim()) {
      showToast("Please fill in all required delivery fields.", "error");
      return;
    }
    if (hasCompatibleZones && !selectedZone) {
      showToast("Please select a delivery zone for your location.", "error");
      return;
    }

    try {
      localStorage.setItem(
        CHECKOUT_INFO_KEY,
        JSON.stringify({ name, email, phone, address, city, stateVal, country })
      );
    } catch {
      // ignore storage errors
    }

    const orderPayload = {
      items: checkoutRequest.items.map(({ product_id, quantity, selected_variant }) => ({
        product_id,
        quantity,
        ...(selected_variant ? { selected_variant } : {}),
      })),
      couponCode: appliedCoupon?.code || undefined,
      deliveryZoneId: selectedZone ? selectedZone.id : undefined,
      clearCartOnSuccess: Boolean(checkoutRequest.clearCartOnSuccess),
      customer: {
        name: name.trim(),
        email: email.trim(),
        phone_number: phone.trim(),
        address: address.trim(),
        city: city.trim(),
        state: stateVal.trim(),
        country: country.trim(),
      },
    };
    const payloadSignature = JSON.stringify(orderPayload);

    setSubmitting(true);
    try {
      let orderId: string;
      let txRef: string | undefined;
      let totalAmount: number;
      let guestToken: string | undefined;

      if (activeOrderRef.current?.signature === payloadSignature) {
        const retry = await orderService.retryPayment(
          activeOrderRef.current.orderId,
          activeOrderRef.current.guestToken
        );
        orderId = retry.orderId;
        txRef = retry.txRef;
        totalAmount = retry.totalAmount;
        guestToken = activeOrderRef.current.guestToken;
      } else {
        const orderData = await orderService.createOrder(orderPayload);
        orderId = orderData.orderId;
        txRef = orderData.txRef;
        totalAmount = Number(orderData.totalAmount);
        guestToken = orderData.guestToken;
        activeOrderRef.current = {
          signature: payloadSignature,
          orderId,
          guestToken,
        };
        saveGuestOrderToken(orderId, guestToken);
      }

      await loadFlutterwaveScript();

      const publicKey = process.env.NEXT_PUBLIC_FLUTTERWAVE_PUBLIC_KEY;
      if (!publicKey || !window.FlutterwaveCheckout) {
        showToast("Flutterwave checkout is not configured", "error");
        setSubmitting(false);
        return;
      }

      const activeRequest = checkoutRequest;

      window.FlutterwaveCheckout({
        public_key: publicKey,
        tx_ref: txRef || orderId,
        amount: totalAmount,
        currency: "NGN",
        payment_options: "card,mobilemoney,ussd,banktransfer",
        customer: {
          email: email.trim(),
          phone_number: phone.trim(),
          name: name.trim(),
        },
        customizations: {
          title: activeRequest.title,
          description: activeRequest.description,
        },
        callback: async (response: FlutterwavePaymentResponse) => {
          if (response.status === "successful" || response.status === "completed") {
            try {
              await orderService.verifyPayment({
                transactionId: response.transaction_id,
                orderId,
                clearCart: Boolean(activeRequest.clearCartOnSuccess),
                ...(guestToken ? { guestToken } : {}),
              });
              activeOrderRef.current = null;
              if (activeRequest.clearCartOnSuccess) {
                if (!user) {
                  await clearCart();
                } else {
                  await refreshCart();
                }
              }
              showToast("Payment verified! Your order has been placed.");
              activeRequest.onSuccess?.(orderId);
              closeCheckout();
              router.push(`/orders/${orderId}`);
            } catch (err) {
              showToast(
                err instanceof Error
                  ? `${err.message} — Redirecting to your order page.`
                  : "Payment received; verifying on your order page.",
                "error"
              );
              activeOrderRef.current = null;
              closeCheckout();
              router.push(
                guestToken
                  ? `/orders/${orderId}?token=${encodeURIComponent(guestToken)}`
                  : `/orders/${orderId}`
              );
            }
          } else {
            showToast("Payment was not completed", "error");
          }
          setSubmitting(false);
        },
        onclose: () => {
          setSubmitting(false);
        },
      });
    } catch (err) {
      if (activeOrderRef.current?.signature === payloadSignature) {
        activeOrderRef.current = null;
      }
      console.error("Checkout error:", err);
      showToast(
        err instanceof Error ? err.message : "Checkout failed. Please try again.",
        "error"
      );
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[3000] bg-black/50 flex items-center justify-center p-4 overflow-y-auto"
      onClick={closeCheckout}
    >
      <div
        className="bg-white w-full max-w-lg p-6 sm:p-8 relative shadow-xl my-8"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={closeCheckout}
          className="absolute top-4 right-4 text-neutral-600 hover:text-black cursor-pointer"
          aria-label="Close checkout form"
        >
          <X className="w-6 h-6" />
        </button>

        <h2 className="font-retro text-xl sm:text-2xl uppercase mb-1">Delivery Details</h2>
        <p className="text-sm text-neutral-600 mb-5">
          Enter where we should deliver your order. No account required.
        </p>

        <form onSubmit={handleSubmit} className="space-y-3.5 text-sm">
          <div>
            <label className="block font-semibold mb-1">Full Name *</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your full name"
              className="w-full px-3 py-2.5 border border-neutral-300 focus:outline-none focus:border-[#0066FF]"
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold mb-1">Email *</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-3 py-2.5 border border-neutral-300 focus:outline-none focus:border-[#0066FF]"
                required
              />
            </div>

            <div>
              <label className="block font-semibold mb-1">Phone Number *</label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+234 ..."
                className="w-full px-3 py-2.5 border border-neutral-300 focus:outline-none focus:border-[#0066FF]"
                required
              />
            </div>
          </div>

          <div className="relative">
            <label className="block font-semibold mb-1">Delivery Address *</label>
            <input
              type="text"
              value={address}
              onChange={(e) => {
                setAddress(e.target.value);
                setShowSuggestions(true);
              }}
              onFocus={() => setShowSuggestions(true)}
              placeholder="Start typing your street, area, or landmark..."
              className="w-full px-3 py-2.5 border border-neutral-300 focus:outline-none focus:border-[#0066FF]"
              required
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

          {hasCompatibleZones && (
            <div>
              <label className="block font-semibold mb-1">
                Delivery Zone (Abuja Area / State) *
              </label>
              <select
                value={selectedZone ? selectedZoneId : ""}
                onChange={(e) => setSelectedZoneId(e.target.value)}
                required
                className="w-full px-3 py-2.5 border border-neutral-300 bg-white focus:outline-none focus:border-[#0066FF] cursor-pointer"
              >
                <option value="">Select delivery zone</option>
                {compatibleAbujaAreas.length > 0 && (
                  <optgroup label="Abuja (Areas / LGAs)">
                    {compatibleAbujaAreas.map((z) => (
                      <option key={z.id} value={z.id}>
                        {z.name} — {formatNaira(z.fee)}
                      </option>
                    ))}
                  </optgroup>
                )}
                {compatibleStateZones.length > 0 && (
                  <optgroup label="Outside Abuja (States)">
                    {compatibleStateZones.map((z) => (
                      <option key={z.id} value={z.id}>
                        {z.name} — {formatNaira(z.fee)}
                      </option>
                    ))}
                  </optgroup>
                )}
                {compatibleInternationalZones.length > 0 && (
                  <optgroup label="International">
                    {compatibleInternationalZones.map((z) => (
                      <option key={z.id} value={z.id}>
                        {z.name} — {formatNaira(z.fee)}
                      </option>
                    ))}
                  </optgroup>
                )}
              </select>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold mb-1">City *</label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Abuja"
                className="w-full px-3 py-2.5 border border-neutral-300 focus:outline-none focus:border-[#0066FF]"
                required
              />
            </div>

            <div>
              <label className="block font-semibold mb-1">State</label>
              <input
                type="text"
                value={stateVal}
                onChange={(e) => setStateVal(e.target.value)}
                placeholder="FCT Abuja"
                className="w-full px-3 py-2.5 border border-neutral-300 focus:outline-none focus:border-[#0066FF]"
              />
            </div>

            <div>
              <label className="block font-semibold mb-1">Country *</label>
              <input
                type="text"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                placeholder="Nigeria"
                className="w-full px-3 py-2.5 border border-neutral-300 focus:outline-none focus:border-[#0066FF]"
                required
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold mb-1">Coupon Code (Optional)</label>
            <div className="flex gap-2">
              <input
                type="text"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                placeholder="Enter promo code"
                className="flex-1 px-3 py-2 border border-neutral-300 focus:outline-none focus:border-[#0066FF] uppercase"
              />
              <button
                type="button"
                disabled={checkingCoupon}
                onClick={handleApplyCoupon}
                className="px-4 py-2 border border-neutral-900 text-neutral-900 hover:bg-neutral-900 hover:text-white text-xs font-semibold uppercase cursor-pointer"
              >
                {checkingCoupon ? "..." : "Apply"}
              </button>
            </div>
            {appliedCoupon && (
              <div className="flex items-center justify-between text-xs text-green-700 font-semibold mt-1">
                <span>
                  {appliedCoupon.code} applied — {appliedCoupon.discount_percent}% off
                </span>
                <button
                  type="button"
                  onClick={removeCoupon}
                  className="text-neutral-500 hover:text-black underline cursor-pointer font-normal"
                >
                  Remove
                </button>
              </div>
            )}
          </div>

          <div className="border border-neutral-200 bg-neutral-50 p-3.5 space-y-1.5 text-xs font-mono">
            {(() => {
              const subtotal = checkoutRequest.items.reduce((sum, reqItem) => {
                if (typeof reqItem.unitPrice === "number") {
                  return sum + reqItem.unitPrice * reqItem.quantity;
                }
                const prod = products.find(
                  (p) => String(p.id).toLowerCase() === String(reqItem.product_id).toLowerCase()
                );
                if (!prod) return sum;
                const { unitPrice } = getEffectiveProductPrice(prod);
                return sum + unitPrice * reqItem.quantity;
              }, 0);
              const deliveryFee = selectedZone
                ? selectedZone.fee
                : getDeliveryFee(stateVal, country, city);
              const discount = appliedCoupon
                ? Math.round((subtotal * appliedCoupon.discount_percent) / 100)
                : 0;
              const grandTotal = Math.max(0, subtotal - discount) + deliveryFee;
              return (
                <>
                  <div className="flex justify-between text-neutral-600">
                    <span>Subtotal</span>
                    <span>{formatNaira(subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-neutral-600">
                    <span>Delivery Fee</span>
                    <span>{formatNaira(deliveryFee)}</span>
                  </div>
                  {discount > 0 && (
                    <div className="flex justify-between text-green-700">
                      <span>Discount ({appliedCoupon?.code})</span>
                      <span>-{formatNaira(discount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between font-bold text-sm text-black border-t border-neutral-200 pt-1.5 mt-1.5">
                    <span>Total</span>
                    <span>{formatNaira(grandTotal)}</span>
                  </div>
                </>
              );
            })()}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 bg-[#0066FF] hover:bg-[#0052CC] disabled:bg-neutral-300 text-white font-semibold uppercase tracking-wider cursor-pointer transition-colors mt-2"
          >
            {submitting ? "Opening Payment..." : "Proceed to Payment"}
          </button>
        </form>
      </div>
    </div>
  );
}
