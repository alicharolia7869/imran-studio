/**
 * Imran Studio - Session management.
 *
 * Sessions are stored server-side. The JWT itself is never stored in plain
 * text; only its bcrypt hash is kept so a token leak from the store does not
 * directly yield valid session tokens.
 */

import { JsonStore } from "./store";
import { STORE_PATHS } from "./store";
import type { Session, User } from "@/types/auth";
import { comparePassword, hashPassword } from "./crypto";
import { SECURITY } from "@/types/auth";

export const sessionStore = new JsonStore<Session>(STORE_PATHS.sessions, []);

/** Create a new session record after a successful login. */
export async function createSession({
  userId,
  token,
  ip,
  userAgent,
}: {
  userId: string;
  token: string;
  ip?: string;
  userAgent?: string;
}): Promise<Session> {
  const tokenHash = await hashPassword(token); // reuse bcrypt as a one-way hash
  const now = new Date();
  const expiresAt = new Date(now.getTime() + SECURITY.sessionTtlMs).toISOString();
  const session: Session = {
    id: `sess_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`,
    userId,
    tokenHash,
    expiresAt,
    createdAt: now.toISOString(),
    ip,
    userAgent,
    isRevoked: false,
  };
  return sessionStore.create(session);
}

/** Find a session by id. */
export async function getSession(id: string): Promise<Session | undefined> {
  return sessionStore.get(id);
}

/** Verify a JWT against a stored session. Returns the session if valid. */
export async function validateSession(
  sessionId: string,
  token: string,
): Promise<Session | null> {
  const session = await sessionStore.get(sessionId);
  if (!session) return null;
  if (session.isRevoked) return null;
  if (new Date(session.expiresAt) <= new Date()) return null;
  const tokenMatches = await comparePassword(token, session.tokenHash);
  if (!tokenMatches) return null;
  return session;
}

/** Revoke (logout) a session. */
export async function revokeSession(id: string): Promise<boolean> {
  const session = await sessionStore.get(id);
  if (!session) return false;
  await sessionStore.update(id, { isRevoked: true });
  return true;
}

/** Revoke all sessions for a user (e.g. password change). */
export async function revokeAllUserSessions(userId: string): Promise<void> {
  const sessions = await sessionStore.list();
  for (const session of sessions) {
    if (session.userId === userId && !session.isRevoked) {
      await sessionStore.update(session.id, { isRevoked: true });
    }
  }
}

/** Clean up expired sessions. */
export async function cleanupExpiredSessions(): Promise<number> {
  const sessions = await sessionStore.list();
  const now = new Date();
  let removed = 0;
  for (const session of sessions) {
    if (session.isRevoked || new Date(session.expiresAt) <= now) {
      await sessionStore.remove(session.id);
      removed += 1;
    }
  }
  return removed;
}

/** Build a sanitized user object (no password hash) for session context. */
export function sanitizeUser(user: User): Omit<User, "passwordHash"> {
  const { passwordHash, ...rest } = user;
  return rest;
}
