/**
 * Imran Studio - Phase 19 RBAC guard unit tests.
 * Tests requireAuth / requirePermission / requireAdmin against real
 * session + JWT validation, using the file-backed auth store.
 */

import { NextResponse } from "next/server";
import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { requireAuth, requirePermission, requireAdmin } from "../guard";
import { signAccessToken } from "../jwt";
import { createSession, sessionStore } from "../sessions";
import { userStore } from "../users";
import { roleStore } from "../roles";
import { auditStore } from "../audit";
import { DEFAULT_ROLES, ROLE_KEYS, PERMISSIONS } from "@/types/auth";

async function clearStores(): Promise<void> {
  await userStore.replaceAll([]);
  await sessionStore.replaceAll([]);
  await roleStore.replaceAll([]);
  await auditStore.replaceAll([]);
}

async function seedRoles(): Promise<void> {
  const now = new Date().toISOString();
  await roleStore.replaceAll(
    DEFAULT_ROLES.map((role) => ({
      ...role,
      id: role.name,
      createdAt: now,
      updatedAt: now,
    })),
  );
}

/** Creates a user + session and returns request headers carrying the session cookie. */
async function authenticatedHeaders(roleId: string) {
  const now = new Date().toISOString();
  const user = await userStore.create({
    id: `user_guard_${roleId}`,
    email: `guard-${roleId}@imran.test`,
    passwordHash: "x",
    fullName: "Guard User",
    roleId,
    isActive: true,
    createdAt: now,
    updatedAt: now,
    lastLoginAt: undefined,
    passwordChangedAt: undefined,
    failedLoginAttempts: 0,
  } as never);
  const session = await createSession({ userId: user.id, token: "dummy", ip: "127.0.0.1" });
  const token = await signAccessToken({
    sub: user.id,
    email: user.email,
    roleId,
    sessionId: session.id,
  });
  const { hashPassword } = await import("../crypto");
  await sessionStore.update(session.id, { tokenHash: await hashPassword(token) });
  const headers = new Headers();
  headers.set("cookie", `imran_studio_session=${token}`);
  return { headers, user };
}

describe("requireAuth", async (t) => {
  await test.before(async () => {
    await clearStores();
    await seedRoles();
  });

  await test("returns 401 without a session cookie", async () => {
    const guard = await requireAuth(new Headers());
    assert.ok(guard instanceof NextResponse);
    assert.strictEqual(guard.status, 401);
  });

  await test("returns the user for a valid session", async () => {
    const { headers } = await authenticatedHeaders("admin");
    const result = await requireAuth(headers);
    assert.ok(!(result instanceof NextResponse));
    assert.strictEqual((result as { user: { id: string } }).user.id, "user_guard_admin");
  });

  await test("returns 401 for a revoked session", async () => {
    const { headers } = await authenticatedHeaders("admin");
    const sessions = await sessionStore.list();
    await sessionStore.update(sessions[0].id, { isRevoked: true });
    const guard = await requireAuth(headers);
    assert.ok(guard instanceof NextResponse);
    assert.strictEqual(guard.status, 401);
  });
});

describe("requirePermission", async (t) => {
  await test.before(async () => {
    await clearStores();
    await seedRoles();
  });

  await test("returns 401 without a session cookie", async () => {
    const guard = await requirePermission(new Headers(), PERMISSIONS.ordersView);
    assert.ok(guard instanceof NextResponse);
    assert.strictEqual(guard.status, 401);
  });

  await test("allows a user who holds the permission", async () => {
    const { headers } = await authenticatedHeaders("staff");
    const result = await requirePermission(headers, PERMISSIONS.ordersView);
    assert.ok(!(result instanceof NextResponse));
    assert.strictEqual((result as { user: { id: string } }).user.id, "user_guard_staff");
  });

  await test("denies a user who lacks the permission (403)", async () => {
    const { headers } = await authenticatedHeaders("staff");
    const guard = await requirePermission(headers, PERMISSIONS.usersCreate);
    assert.ok(guard instanceof NextResponse);
    assert.strictEqual(guard.status, 403);
  });

  await test("denies an inactive user", async () => {
    const { headers } = await authenticatedHeaders("staff");
    await userStore.update("user_guard_staff", { isActive: false });
    const guard = await requirePermission(headers, PERMISSIONS.ordersView);
    assert.ok(guard instanceof NextResponse);
    assert.strictEqual(guard.status, 401);
  });
});

describe("requireAdmin", async (t) => {
  await test.before(async () => {
    await clearStores();
    await seedRoles();
  });

  await test("denies non-admin roles (403)", async () => {
    const { headers } = await authenticatedHeaders("staff");
    const guard = await requireAdmin(headers);
    assert.ok(guard instanceof NextResponse);
    assert.strictEqual(guard.status, 403);
  });

  await test("allows admin", async () => {
    const { headers } = await authenticatedHeaders("admin");
    const result = await requireAdmin(headers);
    assert.ok(!(result instanceof NextResponse));
  });

  await test("returns 401 without a session cookie", async () => {
    const guard = await requireAdmin(new Headers());
    assert.ok(guard instanceof NextResponse);
    assert.strictEqual(guard.status, 401);
  });
});

// Leave the auth store clean for other test files.
clearStores();
