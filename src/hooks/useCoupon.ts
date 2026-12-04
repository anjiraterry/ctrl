"use client";

import { useState } from "react";
import { couponService } from "@/services/couponService";
import { useAppStore } from "@/store/useAppStore";

export function useCoupon() {
  const showToast = useAppStore((s) => s.showToast);
  const [couponInput, setCouponInputState] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    discount_percent: number;
  } | null>(null);
  const [checkingCoupon, setCheckingCoupon] = useState(false);

  const setCouponInput = (value: string) => {
    setCouponInputState(value);
    if (appliedCoupon && value.trim().toUpperCase() !== appliedCoupon.code) {
      setAppliedCoupon(null);
    }
  };

  const removeCoupon = () => {
    setCouponInputState("");
    setAppliedCoupon(null);
  };

  const applyCoupon = async () => {
    if (!couponInput.trim()) return;
    setCheckingCoupon(true);
    try {
      const data = await couponService.validate(couponInput.trim());
      setAppliedCoupon(data);
      showToast(`Coupon ${data.code} applied (${data.discount_percent}% off)`);
    } catch (err) {
      setAppliedCoupon(null);
      showToast(err instanceof Error ? err.message : "Invalid coupon", "error");
    } finally {
      setCheckingCoupon(false);
    }
  };

  return {
    couponInput,
    setCouponInput,
    appliedCoupon,
    checkingCoupon,
    applyCoupon,
    removeCoupon,
  };
}
