/**
 * Imran Studio - POST /api/auth/forgot-password
 *
 * Issues a time-limited, single-use password-reset token for the given email.
 * Does not reveal whether the email exists (prevents user enumeration). In a
 * production deployment the token is delivered via email; this store keeps it
 * server-side so the reset endpoint can validate it.
 */

import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { JsonStore } from "@/lib/auth/store";
import { STORE_PATHS } from "@/lib/auth/store";
import { findUserByEmail } from "@/lib/auth/users";
import { writeAuditLog } from "@/lib/auth/audit";
import { randomBytes } from "crypto";
import { rateLimit } from "@/lib/auth/rate-limit";
import { SECURITY } from "@/types/auth";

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
  const { email } = await request.json().catch(() => ({}));
  if (!email || typeof email !== "string") {
    return NextResponse.json({ error: "Email is required" }, { status: 400 });
  }

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0].trim() || undefined;

  const limit = rateLimit({ key: `forgot:${ip ?? "unknown"}`, maxRequests: 5, windowMs: 60 * 1000 });
  if (!limit.allowed) {
    return NextResponse.json({ error: "Too many reset requests. Please try again later." }, { status: 429 });
  }

  // Look up user but do not reveal existence.
  const user = await findUserByEmail(email.toLowerCase());
  const token = randomBytes(32).toString("hex");

  if (user) {
    const tokenHash = await (await import("bcrypt")).hash(token, 10);
    await resetTokenStore.create({
      id: `rst_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`,
      userId: user.id,
      tokenHash,
      expiresAt: new Date(Date.now() + SECURITY.resetTokenTtlMs).toISOString(),
      used: false,
    });
    await writeAuditLog({
      userId: user.id,
      action: "auth.password_reset",
      entityType: "user",
      entityId: user.id,
      metadata: { ip },
      ip,
    });
  }

  // Always return success to avoid email enumeration.
  return NextResponse.json({
    success: true,
    message: "If an account exists for this email, a reset link has been issued.",
  });
}
