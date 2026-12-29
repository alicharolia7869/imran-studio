/**
 * Imran Studio - POST /api/auth/change-password
 *
 * Authenticated users can change their own password. Requires the current
 * password. All sessions are invalidated on success.
 */

import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth/auth-service";
import { changeUserPassword } from "@/lib/auth/users";
import { writeAuditLog } from "@/lib/auth/audit";
import { validatePassword } from "@/lib/auth/crypto";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const current = await getCurrentUser(request.headers);
  if (!current) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const { currentPassword, newPassword } = await request.json().catch(() => ({}));
  if (!currentPassword || !newPassword) {
    return NextResponse.json({ error: "Current password and new password are required" }, { status: 400 });
  }

  const check = validatePassword(newPassword);
  if (!check.valid) {
    return NextResponse.json({ error: check.message }, { status: 400 });
  }

  try {
    await changeUserPassword(current.user.id, {
      currentPassword: String(currentPassword),
      newPassword: String(newPassword),
    });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Password change failed" }, { status: 400 });
  }

  await writeAuditLog({
    userId: current.user.id,
    action: "auth.password_change",
    entityType: "user",
    entityId: current.user.id,
    ip: request.headers.get("x-forwarded-for")?.split(",")[0].trim() || undefined,
  });

  return NextResponse.json({ success: true });
}
