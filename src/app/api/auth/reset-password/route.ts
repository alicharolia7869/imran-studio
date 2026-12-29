/**
 * Imran Studio - POST /api/auth/reset-password
 *
 * Resets a user's password using a time-limited, single-use reset token.
 * On success the token is marked used and all sessions are invalidated.
 */

import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { JsonStore } from "@/lib/auth/store";
import { STORE_PATHS } from "@/lib/auth/store";
import { resetUserPassword, userStore } from "@/lib/auth/users";
import { writeAuditLog } from "@/lib/auth/audit";
import { validatePassword } from "@/lib/auth/crypto";
import { rateLimit } from "@/lib/auth/rate-limit";

export const runtime = "nodejs";

interface ResetToken {
  id: string;
  userId: string;
  tokenHash: string;
  expiresAt: string;
  used: boolean;
}

const resetTokenStore = new JsonStore<ResetToken>(STORE_PATHS.resetTokens, []);

export async function POST(request: NextRequest) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0].trim() || undefined;

  const limit = rateLimit({ key: `reset:${ip ?? "unknown"}`, maxRequests: 5, windowMs: 60 * 1000 });
  if (!limit.allowed) {
    return NextResponse.json({ error: "Too many reset attempts. Please try again later." }, { status: 429 });
  }

  const { token, newPassword } = await request.json().catch(() => ({}));
  if (!token || !newPassword) {
    return NextResponse.json({ error: "Reset token and new password are required" }, { status: 400 });
  }

  const check = validatePassword(newPassword);
  if (!check.valid) {
    return NextResponse.json({ error: check.message }, { status: 400 });
  }

  const now = new Date();
  const tokens = await resetTokenStore.list();
  const candidate = tokens.find(
    (t) => !t.used && new Date(t.expiresAt) > now,
  );

  if (!candidate) {
    return NextResponse.json({ error: "Invalid or expired reset token" }, { status: 400 });
  }

  // The reset token is bound to candidate.userId: only the owner of this
  // token record may reset that user's password. Never trust a userId from
  // the request body.
  const tokenValid = await (await import("bcrypt")).compare(String(token), candidate.tokenHash);
  if (!tokenValid) {
    return NextResponse.json({ error: "Invalid or expired reset token" }, { status: 400 });
  }

  const user = await userStore.get(candidate.userId);
  if (!user || !user.isActive) {
    return NextResponse.json({ error: "Invalid or expired reset token" }, { status: 400 });
  }

  await resetUserPassword(candidate.userId, String(newPassword));

  await resetTokenStore.update(candidate.id, { used: true });

  await writeAuditLog({
    userId: candidate.userId,
    action: "auth.password_reset",
    entityType: "user",
    entityId: candidate.userId,
    metadata: { ip },
    ip,
  });

  return NextResponse.json({ success: true });
}
