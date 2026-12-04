"use client";

import { useState } from "react";
import { userService } from "@/services/userService";
import { useAppStore } from "@/store/useAppStore";

export function useUser() {
  const user = useAppStore((s) => s.user);
  const authLoading = useAppStore((s) => s.authLoading);
  const likedProductIds = useAppStore((s) => s.likedProductIds);
  const toggleLike = useAppStore((s) => s.toggleLike);
  const refreshProfile = useAppStore((s) => s.refreshProfile);
  const showToast = useAppStore((s) => s.showToast);

  const [updating, setUpdating] = useState(false);

  const updateProfile = async (payload: Record<string, unknown>) => {
    setUpdating(true);
    try {
      await userService.updateProfile(payload);
      await refreshProfile();
      showToast("Profile updated successfully!");
      return true;
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to update profile", "error");
      return false;
    } finally {
      setUpdating(false);
    }
  };

  return {
    user,
    authLoading,
    likedProductIds,
    toggleLike,
    refreshProfile,
    updateProfile,
    updating,
  };
}
