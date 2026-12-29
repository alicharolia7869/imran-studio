/**
 * Imran Studio - Auth service (orchestration layer).
 *
 * Combines user authentication, session creation, JWT issuance, rate
 * limiting and audit logging into the login/logout flows used by route
 * handlers.
 */

import { cookies } from "next/headers";
import { signAccessToken, verifyAccessToken } from "./jwt";
import { authenticateUser } from "./users";
import { createSession, revokeSession, validateSession } from "./sessions";
import { writeAuditLog } from "./audit";
import { rateLimit } from "./rate-limit";
import type { LoginResult, AuthUser } from "@/types/auth";
import { buildAuthUser } from "./roles";
import { SECURITY } from "@/types/auth";

const ACCESS_TOKEN_COOKIE = "imran_studio_session";

function getClientIp(headers: Headers): string | undefined {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return headers.get("x-real-ip") || undefined;
}

async function setSessionCookie(token: string, expiresAt: Date): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(ACCESS_TOKEN_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    expires: expiresAt,
  });
}

async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(ACCESS_TOKEN_COOKIE, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    expires: new Date(0),
  });
}

function getSessionToken(headers: Headers): string | undefined {
  return headers.get("cookie")?.split("; ").find((c) => c.startsWith(`${ACCESS_TOKEN_COOKIE}=`))?.split("=")[1];
}

/** Login: authenticate, create session, issue token, set cookie, audit. */
export async function loginService({
  email,
  password,
  headers,
}: {
  email: string;
  password: string;
  headers: Headers;
}): Promise<{ success: true; result: LoginResult } | { success: false; error: string }> {
  const ip = getClientIp(headers);
  const userAgent = headers.get("user-agent") || undefined;

  const limit = rateLimit({ key: `login:${ip ?? "unknown"}`, maxRequests: 10 });
  if (!limit.allowed) {
    await writeAuditLog({
      action: "auth.login_failed",
      entityType: "auth",
      metadata: { reason: "rate_limited", ip },
      ip,
      userAgent,
    });
    return { success: false, error: "Too many login attempts. Please try again later." };
  }

  const result = await authenticateUser(email, password);
  if ("error" in result) {
    await writeAuditLog({
      action: "auth.login_failed",
      entityType: "auth",
      entityId: email,
      metadata: { reason: result.error, ip },
      ip,
      userAgent,
    });
    return { success: false, error: result.error };
  }

  const user = result.user;
  const token = await signAccessToken({
    sub: user.id,
    email: user.email,
    roleId: user.roleId,
    sessionId: "",
    ttlMs: SECURITY.accessTokenTtlMs,
  });

  const session = await createSession({
    userId: user.id,
    token,
    ip,
    userAgent,
  });

  const accessToken = await signAccessToken({
    sub: user.id,
    email: user.email,
    roleId: user.roleId,
    sessionId: session.id,
    ttlMs: SECURITY.accessTokenTtlMs,
  });

  const bcrypt = await import("bcrypt");
  session.tokenHash = await bcrypt.hash(accessToken, 10);

  const expiresAt = new Date(Date.now() + SECURITY.accessTokenTtlMs);
  await setSessionCookie(accessToken, expiresAt);

  const authUser = await buildAuthUser(user);

  await writeAuditLog({
    userId: user.id,
    action: "auth.login",
    entityType: "session",
    entityId: session.id,
    metadata: { role: authUser.role.name, ip },
    ip,
    userAgent,
  });

  return {
    success: true,
    result: { user: authUser, sessionId: session.id, accessToken, expiresAt: expiresAt.toISOString() },
  };
}

/** Logout: revoke session, clear cookie, audit. */
export async function logoutService({
  headers,
  sessionId,
}: {
  headers: Headers;
  sessionId?: string;
}): Promise<{ success: true }> {
  const ip = getClientIp(headers);
  const userAgent = headers.get("user-agent") || undefined;
  const token = getSessionToken(headers);

  if (sessionId) {
    await revokeSession(sessionId);
    await writeAuditLog({
      action: "auth.logout",
      entityType: "session",
      entityId: sessionId,
      ip,
      userAgent,
    });
  } else if (token) {
    const decoded = await verifyAccessToken(token);
    if (decoded) {
      await revokeSession(decoded.sessionId);
      await writeAuditLog({
        action: "auth.logout",
        entityType: "session",
        entityId: decoded.sessionId,
        ip,
        userAgent,
      });
    }
  }

  await clearSessionCookie();
  return { success: true };
}

/** Get the current authenticated user from the request cookies. */
export async function getCurrentUser(headers: Headers): Promise<{
  user: AuthUser;
  sessionId: string;
} | null> {
  const token = getSessionToken(headers);
  if (!token) return null;

  const decoded = await verifyAccessToken(token);
  if (!decoded) return null;

  const session = await validateSession(decoded.sessionId, token);
  if (!session) return null;

  const { findUserById } = await import("./users");
  const userRecord = await findUserById(decoded.sub);
  if (!userRecord || !userRecord.isActive) return null;

  const authUser = await buildAuthUser(userRecord);
  return { user: authUser, sessionId: session.id };
}

export { clearSessionCookie, getSessionToken, ACCESS_TOKEN_COOKIE };

