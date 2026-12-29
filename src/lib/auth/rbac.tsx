"use client";

/**
 * Imran Studio - Frontend RBAC helpers.
 *
 * These restrict *navigation and UI rendering* only. They are NOT a security
 * boundary — every protected API enforces permissions on the backend.
 */

import { useAuth } from "@/hooks/useAuth";
import type { Permission } from "@/types/auth";

export interface RequirePermissionProps {
  permission: Permission;
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

/** Renders children only if the current user has the permission. */
export function RequirePermission({
  permission,
  children,
  fallback,
}: RequirePermissionProps) {
  const { hasPermission, isAuthenticated, isLoading } = useAuth();
  if (isLoading) return null;
  if (!isAuthenticated || !hasPermission(permission)) {
    return fallback ?? null;
  }
  return <>{children}</>;
}

/** Renders children only if the user has all listed permissions. */
export interface RequireAllPermissionsProps {
  permissions: Permission[];
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

export function RequireAllPermissions({
  permissions,
  children,
  fallback,
}: RequireAllPermissionsProps) {
  const { hasAllPermissions, isAuthenticated, isLoading } = useAuth();
  if (isLoading) return null;
  if (!isAuthenticated || !hasAllPermissions(permissions)) {
    return fallback ?? null;
  }
  return <>{children}</>;
}

/** Hook form field validation messages for the login form. */
export function validateLoginForm(email: string, password: string): {
  email?: string;
  password?: string;
} {
  const errors: { email?: string; password?: string } = {};
  if (!email) errors.email = "Email is required";
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = "Enter a valid email address";
  }
  if (!password) errors.password = "Password is required";
  return errors;
}
