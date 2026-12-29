/**
 * Imran Studio - GET/POST /api/auth/users
 *
 * Admin-only: list users and create staff accounts. Prevents unauthorized
 * users from creating administrator accounts.
 */

import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth/auth-service";
import { isAdmin } from "@/lib/auth/roles";
import { userStore } from "@/lib/auth/users";
import { createUserAccount } from "@/lib/auth/users";
import { writeAuditLog } from "@/lib/auth/audit";
import { ROLE_KEYS } from "@/types/auth";

export const runtime = "nodejs";

async function requireAdmin(headers: Headers) {
  const current = await getCurrentUser(headers);
  if (!current) return { error: "Not authenticated", status: 401 };
  if (!isAdmin(current.user)) return { error: "Admin access required", status: 403 };
  return { user: current.user };
}

export async function GET(request: NextRequest) {
  const admin = await requireAdmin(request.headers);
  if ("error" in admin) {
    return NextResponse.json({ error: admin.error }, { status: admin.status });
  }

  const users = await userStore.list();
  const safeUsers = users.map(({ passwordHash, ...u }) => u);
  return NextResponse.json({ success: true, users: safeUsers });
}

export async function POST(request: NextRequest) {
  const admin = await requireAdmin(request.headers);
  if ("error" in admin) {
    return NextResponse.json({ error: admin.error }, { status: admin.status });
  }

  const body = await request.json().catch(() => ({}));
  const { email, password, fullName, roleId, isActive } = body;

  if (!email || !password || !fullName || !roleId) {
    return NextResponse.json({ error: "Email, password, full name and role are required" }, { status: 400 });
  }

  // Prevent non-admin from creating admin accounts. The caller is already
  // verified as admin, but we also guard the target role.
  if (roleId === ROLE_KEYS.admin && !isAdmin(admin.user)) {
    return NextResponse.json({ error: "Only administrators can create administrator accounts" }, { status: 403 });
  }

  try {
    const user = await createUserAccount({ email, password, fullName, roleId, isActive });
    await writeAuditLog({
      userId: admin.user.id,
      action: "auth.account_created",
      entityType: "user",
      entityId: user.id,
      metadata: { role: roleId, email },
    });
    const { passwordHash, ...safeUser } = user;
    return NextResponse.json({ success: true, user: safeUser }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Failed to create user" }, { status: 400 });
  }
}
