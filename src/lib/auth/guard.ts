/**
 * Imran Studio - Authentication & authorization guards for API routes.
 *
 * Each guard validates the session (via the Node.js auth store) and returns
 * either the authenticated user or a NextResponse error to send to the client.
 * Use these at the top of every protected route handler.
 */

import { NextResponse } from "next/server";
import { getCurrentUser } from "./auth-service";
import { hasPermission, isAdmin } from "./roles";
import type { AuthUser, Permission } from "@/types/auth";

/** Require an authenticated user. */
export async function requireAuth(
  headers: Headers,
): Promise<{ user: AuthUser } | NextResponse> {
  const current = await getCurrentUser(headers);
  if (!current) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }
  return { user: current.user };
}

/** Require an authenticated user holding the given permission. */
export async function requirePermission(
  headers: Headers,
  permission: Permission,
): Promise<{ user: AuthUser } | NextResponse> {
  const current = await getCurrentUser(headers);
  if (!current) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }
  if (!hasPermission(current.user, permission)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  return { user: current.user };
}

/** Require an authenticated admin user. */
export async function requireAdmin(
  headers: Headers,
): Promise<{ user: AuthUser } | NextResponse> {
  const current = await getCurrentUser(headers);
  if (!current) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }
  if (!isAdmin(current.user)) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }
  return { user: current.user };
}
