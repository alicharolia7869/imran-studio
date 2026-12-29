/**
 * Imran Studio - Client-side authentication state (Zustand).
 *
 * The session token lives in an HttpOnly cookie (not here). This store holds
 * the user profile + permissions for UI rendering and is re-synced from
 * /api/auth/me on app load. It is NOT persisted across sessions by default —
 * a page refresh triggers a fresh /me check via the useAuth hook.
 */

import { create } from "zustand";
import type { AuthUser, Permission } from "@/types/auth";

interface AuthState {
  user: AuthUser | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  setUser: (user: AuthUser | null) => void;
  setLoading: (loading: boolean) => void;
  login: (user: AuthUser) => void;
  logout: () => void;
  hasPermission: (permission: Permission) => boolean;
  hasAllPermissions: (permissions: Permission[]) => boolean;
  hasAnyPermission: (permissions: Permission[]) => boolean;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  isLoading: true,
  isAuthenticated: false,

  setUser: (user) =>
    set({ user, isAuthenticated: !!user, isLoading: false }),

  setLoading: (loading) => set({ isLoading: loading }),

  login: (user) =>
    set({ user, isAuthenticated: true, isLoading: false }),

  logout: () => set({ user: null, isAuthenticated: false, isLoading: false }),

  hasPermission: (permission) => {
    const { user } = get();
    return !!user && user.permissions.includes(permission);
  },

  hasAllPermissions: (permissions) => {
    const { user } = get();
    return !!user && permissions.every((p) => user.permissions.includes(p));
  },

  hasAnyPermission: (permissions) => {
    const { user } = get();
    return !!user && permissions.some((p) => user.permissions.includes(p));
  },
}));
