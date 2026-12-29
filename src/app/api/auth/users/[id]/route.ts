/**
 * Imran Studio - GET/PATCH/DELETE /api/auth/users/[id]
 *
 * Admin can manage any account. A user can view/update their own account.
 * Deactivation is admin-only.
 */

import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth/auth-service";
import { isAdmin } from "@/lib/auth/roles";
import {
  userStore,
  updateUserAccount,
  deactivateUserAccount,
} from "@/lib/auth/users";
import { writeAuditLog } from "@/lib/auth/audit";

export const runtime = "nodejs";

async function resolveTargetId(
  params: Promise<{ id?: string }>,
): Promise<string> {
  const { id } = await params;
  return String(id);
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id?: string }> },
) {
  const current = await getCurrentUser(request.headers);
  if (!current) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });

  const targetId = await resolveTargetId(params);
  const user = await userStore.get(targetId);
  if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

  const isSelf = current.user.id === targetId;
  if (!isAdmin(current.user) && !isSelf) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { passwordHash, ...safeUser } = user;
  return NextResponse.json({ success: true, user: safeUser });
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id?: string }> },
) {
  const current = await getCurrentUser(request.headers);
  if (!current) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });

  const targetId = await resolveTargetId(params);
  const user = await userStore.get(targetId);
  if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

  const isSelf = current.user.id === targetId;
  if (!isAdmin(current.user) && !isSelf) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await request.json().catch(() => ({}));
  const { email, fullName, roleId, isActive } = body;

  // Self-update: users cannot change their own role or deactivate themselves.
  if (isSelf && !isAdmin(current.user)) {
    delete body.roleId;
    delete body.isActive;
  }

  // Non-admin cannot assign the admin role.
  if (roleId && !isAdmin(current.user)) {
    return NextResponse.json({ error: "Only administrators can assign the admin role" }, { status: 403 });
  }

  try {
    const updated = await updateUserAccount(targetId, { email, fullName, roleId, isActive });
    if (!updated) return NextResponse.json({ error: "User not found" }, { status: 404 });
    await writeAuditLog({
      userId: current.user.id,
      action: "auth.user_updated",
      entityType: "user",
      entityId: targetId,
      metadata: { changedFields: Object.keys(body) },
    });
    const { passwordHash, ...safeUser } = updated;
    return NextResponse.json({ success: true, user: safeUser });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Update failed" }, { status: 400 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id?: string }> },
) {
  const current = await getCurrentUser(request.headers);
  if (!current) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  if (!isAdmin(current.user)) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const targetId = await resolveTargetId(params);
  if (targetId === current.user.id) {
    return NextResponse.json({ error: "Cannot deactivate your own account" }, { status: 400 });
  }

  const success = await deactivateUserAccount(targetId);
  if (!success) return NextResponse.json({ error: "User not found" }, { status: 404 });

  await writeAuditLog({
    userId: current.user.id,
    action: "auth.account_deactivated",
    entityType: "user",
    entityId: targetId,
  });

  return NextResponse.json({ success: true });
}
