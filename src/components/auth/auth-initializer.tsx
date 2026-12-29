"use client";

import { useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";

/**
 * AuthInitializer - Ensures client auth state is synced from /api/auth/me on mount.
 *
 * Without this, a page refresh leaves the Zustand store in its initial state
 * (isLoading: true, user: null) even when a valid session cookie exists.
 */
export function AuthInitializer({ children }: { children: React.ReactNode }) {
  const { refreshUser } = useAuth();

  useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  return <>{children}</>;
}
