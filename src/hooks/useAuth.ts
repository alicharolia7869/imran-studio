/**
 * Imran Studio - useAuth hook.
 *
 * Syncs client auth state with /api/auth/me on mount and provides login /
 * logout helpers that call the API routes. The session token is managed by
 * the HttpOnly cookie; this hook only mirrors the user profile for the UI.
 */

"use client";

import { useEffect, useCallback } from "react";
import { useAuthStore } from "@/store/useAuthStore";
import type { AuthUser } from "@/types/auth";
import { PERMISSIONS } from "@/types/auth";

const API_BASE = "";

async function fetchJson(path: string, options?: RequestInit): Promise<any> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { "Content-Type": "application/json", ...options?.headers },
    ...options,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || `Request failed (${res.status})`);
  }
  return res.json();
}

/** Login via the API and store the user profile. */
export async function login(email: string, password: string): Promise<AuthUser> {
  const data = await fetchJson("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  });
  const user = data.user as AuthUser;
  useAuthStore.getState().login(user);
  return user;
}

/** Logout via the API and clear client state. */
export async function logout(): Promise<void> {
  try {
    await fetchJson("/api/auth/logout", { method: "POST" });
  } catch {
    // Ignore network errors during logout; clear local state regardless.
  }
  useAuthStore.getState().logout();
}

/** Refresh the current user from /api/auth/me. */
export async function refreshUser(): Promise<AuthUser | null> {
  try {
    const data = await fetchJson("/api/auth/me");
    const user = data.user as AuthUser;
    useAuthStore.getState().setUser(user);
    return user;
  } catch {
    useAuthStore.getState().setUser(null);
    return null;
  }
}

export function useAuth() {
  const store = useAuthStore();
  const { user, isLoading, isAuthenticated, setLoading } = store;

  const loginWithCredentials = useCallback(
    async (email: string, password: string) => {
      setLoading(true);
      try {
        return await login(email, password);
      } finally {
        setLoading(false);
      }
    },
    [setLoading],
  );

  const logoutWithApi = useCallback(async () => {
    setLoading(true);
    try {
      await logout();
    } finally {
      setLoading(false);
    }
  }, [setLoading]);

  return {
    user,
    isLoading,
    isAuthenticated,
    login: loginWithCredentials,
    logout: logoutWithApi,
    refreshUser,
    hasPermission: store.hasPermission,
    hasAllPermissions: store.hasAllPermissions,
    hasAnyPermission: store.hasAnyPermission,
  };
}

export { PERMISSIONS };
