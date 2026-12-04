"use client";

import { useState } from "react";
import { authService } from "@/services/authService";
import { useAppStore } from "@/store/useAppStore";

export function useAuth() {
  const user = useAppStore((s) => s.user);
  const authLoading = useAppStore((s) => s.authLoading);
  const bootstrap = useAppStore((s) => s.bootstrap);
  const refreshProfile = useAppStore((s) => s.refreshProfile);
  const logout = useAppStore((s) => s.logout);
  const showToast = useAppStore((s) => s.showToast);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const login = async (email: string, password: string) => {
    setError(null);
    setSubmitting(true);
    try {
      await authService.login(email, password);
      await bootstrap();
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed.");
      return false;
    } finally {
      setSubmitting(false);
    }
  };

  const signup = async (payload: {
    username: string;
    email: string;
    phone?: string;
    password: string;
  }) => {
    setError(null);
    setSubmitting(true);
    try {
      await authService.signup(payload);
      await bootstrap();
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed.");
      return false;
    } finally {
      setSubmitting(false);
    }
  };

  const updateProfile = async (payload: Record<string, unknown>) => {
    setSubmitting(true);
    try {
      await authService.updateProfile(payload);
      await refreshProfile();
      showToast("Profile updated successfully!");
      return true;
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to update profile", "error");
      return false;
    } finally {
      setSubmitting(false);
    }
  };

  return {
    user,
    authLoading,
    submitting,
    error,
    setError,
    login,
    signup,
    updateProfile,
    logout,
  };
}
