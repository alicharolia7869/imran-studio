/**
 * Imran Studio - POST /api/auth/login
 *
 * Authenticates a user, creates a server-side session, issues a short-lived
 * JWT and sets it as an HttpOnly, Secure, SameSite=Strict cookie.
 *
 * Runtime: nodejs (file-backed store + bcrypt).
 */

import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { loginService } from "@/lib/auth/auth-service";
import { ensureDefaultRoles } from "@/lib/auth/roles";
import { ensureDefaultUser } from "@/lib/auth/users";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  await ensureDefaultRoles();
  await ensureDefaultUser();
  const { email, password } = await request.json().catch(() => ({}));

  if (!email || !password) {
    return NextResponse.json({ error: "Email and password are required" }, { status: 400 });
  }

  const result = await loginService({
    email: String(email),
    password: String(password),
    headers: request.headers,
  });

  if (!result.success) {
    return NextResponse.json({ error: result.error }, { status: 401 });
  }

  return NextResponse.json({
    success: true,
    user: result.result.user,
    expiresAt: result.result.expiresAt,
  });
}
