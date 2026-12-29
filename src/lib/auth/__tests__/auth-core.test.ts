/**
 * Imran Studio - Phase 19 auth core unit tests.
 * Covers password hashing, user accounts, sessions, JWT, roles/permissions
 * and rate limiting. Runs against the file-backed auth store under
 * src/data/auth/; stores are cleared before/after each test file.
 */

import { test, describe } from "node:test";
import assert from "node:assert/strict";
import {
  hashPassword,
  comparePassword,
  validatePassword,
} from "../crypto";
import {
  createUserAccount,
  authenticateUser,
  changeUserPassword,
  resetUserPassword,
  userStore,
} from "../users";
import { createSession, validateSession, revokeSession, sessionStore } from "../sessions";
import { signAccessToken, verifyAccessToken } from "../jwt";
import {
  hasPermission,
  hasAllPermissions,
  hasAnyPermission,
  isAdmin,
  buildAuthUser,
  roleStore,
} from "../roles";
import { rateLimit, resetRateLimit } from "../rate-limit";
import { DEFAULT_ROLES, ROLE_KEYS, PERMISSIONS, type User } from "@/types/auth";

async function clearStores(): Promise<void> {
  await userStore.replaceAll([]);
  await sessionStore.replaceAll([]);
  await roleStore.replaceAll([]);
}

async function seedRoles(): Promise<void> {
  const now = new Date().toISOString();
  const roles = DEFAULT_ROLES.map((role) => ({
    ...role,
    id: role.name,
    createdAt: now,
    updatedAt: now,
  }));
  await roleStore.replaceAll(roles);
}

function makeUser(overrides: Partial<User> = {}): User {
  return {
    id: `user_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`,
    email: `user-${Date.now()}@example.com`,
    passwordHash: "",
    fullName: "Test User",
    roleId: "role_admin",
    isActive: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    lastLoginAt: undefined,
    passwordChangedAt: undefined,
    failedLoginAttempts: 0,
    ...overrides,
  } as User;
}

describe("crypto", async (t) => {
  await test("hash/compare roundtrip", async () => {
    const hash = await hashPassword("Secret123!");
    assert.ok(typeof hash === "string" && hash.startsWith("$2b$"));
    assert.ok(await comparePassword("Secret123!", hash));
    assert.ok(!(await comparePassword("wrong", hash)));
  });

  await test("validatePassword policy", () => {
    assert.ok(!validatePassword("short").valid);
    assert.ok(!validatePassword("a".repeat(129)).valid);
    assert.ok(validatePassword("Valid123").valid);
  });
});

describe("users", async (t) => {
  await test.before(async () => {
    await clearStores();
    await seedRoles();
  });

  await test("create and authenticate", async () => {
    const user = await createUserAccount({
      email: "alice@imran.test",
      password: "Secret123!",
      fullName: "Alice",
      roleId: "role_admin",
    });
    assert.ok(user.id);
    assert.ok(user.passwordHash);
    assert.notStrictEqual(user.passwordHash, "Secret123!");

    const result = await authenticateUser("alice@imran.test", "Secret123!");
    assert.ok("user" in result);
    assert.strictEqual((result as { user: User }).user.email, "alice@imran.test");

    const wrong = await authenticateUser("alice@imran.test", "BadPass123!");
    assert.ok("error" in wrong);

    const missing = await authenticateUser("nope@imran.test", "Secret123!");
    assert.ok("error" in missing);
  });

  await test("lockout after 5 failed attempts", async () => {
    await createUserAccount({
      email: "bob@imran.test",
      password: "Secret123!",
      fullName: "Bob",
      roleId: "role_staff",
    });
    for (let i = 0; i < 5; i++) {
      const result = await authenticateUser("bob@imran.test", "wrong");
      assert.ok("error" in result);
    }
    const locked = await authenticateUser("bob@imran.test", "Secret123!");
    assert.ok("error" in locked);
    assert.match(locked.error, /temporarily locked/);
  });

  await test("deactivated user cannot log in", async () => {
    await createUserAccount({
      email: "carol@imran.test",
      password: "Secret123!",
      fullName: "Carol",
      roleId: "role_staff",
      isActive: false,
    });
    const result = await authenticateUser("carol@imran.test", "Secret123!");
    assert.ok("error" in result);
    assert.match(result.error, /deactivated/);
  });

  await test("change password invalidates old", async () => {
    const user = await createUserAccount({
      email: "dave@imran.test",
      password: "OldPass123!",
      fullName: "Dave",
      roleId: "role_staff",
    });
    await changeUserPassword(user.id, { currentPassword: "OldPass123!", newPassword: "NewPass123!" });
    const old = await authenticateUser("dave@imran.test", "OldPass123!");
    assert.ok("error" in old);
    const latest = await authenticateUser("dave@imran.test", "NewPass123!");
    assert.ok("user" in latest);
  });

  await test("reset password sets new password for target user only", async () => {
    const victim = await createUserAccount({
      email: "eve@imran.test",
      password: "VictimPass123!",
      fullName: "Eve",
      roleId: "role_tailor",
    });
    const attacker = await createUserAccount({
      email: "mallory@imran.test",
      password: "MalloryPass123!",
      fullName: "Mallory",
      roleId: "role_tailor",
    });

    await resetUserPassword(victim.id, "ResetVictim123!");
    const victimAfter = await authenticateUser("eve@imran.test", "ResetVictim123!");
    assert.ok("user" in victimAfter);
    const attackerStill = await authenticateUser("mallory@imran.test", "MalloryPass123!");
    assert.ok("user" in attackerStill);

    await assert.rejects(
      resetUserPassword("user_does_not_exist", "Whatever123!"),
      /User not found/,
    );
  });
});
describe("sessions", async (t) => {
  await test.before(async () => {
    await clearStores();
    await seedRoles();
  });

  await test("validateSession roundtrip", async () => {
    const user = makeUser({ roleId: "role_admin" });
    const created = await createSession({
      userId: user.id,
      token: "session-token-abc",
      ip: "127.0.0.1",
      userAgent: "test",
    });

    const session = await validateSession(created.id, "session-token-abc");
    assert.ok(session);
    assert.strictEqual(session.userId, user.id);

    assert.strictEqual(await validateSession(created.id, "wrong-token"), null);
    assert.strictEqual(await validateSession("sess_nope", "session-token-abc"), null);

    await revokeSession(created.id);
    assert.strictEqual(await validateSession(created.id, "session-token-abc"), null);
  });

  await test("expired session is invalid", async () => {
    const user = makeUser();
    const created = await createSession({
      userId: user.id,
      token: "expired-token",
    });
    await sessionStore.update(created.id, { expiresAt: new Date(0).toISOString() });
    assert.strictEqual(await validateSession(created.id, "expired-token"), null);
  });
});

describe("jwt", async (t) => {
  await test("sign and verify access token", async () => {
    const token = await signAccessToken({
      sub: "user_1",
      email: "a@b.test",
      roleId: "role_admin",
      sessionId: "sess_1",
    });
    const payload = await verifyAccessToken(token);
    assert.ok(payload);
    assert.strictEqual(payload.sub, "user_1");
    assert.strictEqual(payload.roleId, "role_admin");
    assert.strictEqual(payload.sessionId, "sess_1");
  });

  await test("rejects tampered token", async () => {
    const token = await signAccessToken({
      sub: "user_1",
      email: "a@b.test",
      roleId: "role_admin",
      sessionId: "sess_1",
    });
    const tampered = token.slice(0, -5) + "XXXXX";
    assert.strictEqual(await verifyAccessToken(tampered), null);
  });
});

describe("roles & permissions", async (t) => {
  await test.before(async () => {
    await clearStores();
    await seedRoles();
  });

  await test("admin holds every default permission", async () => {
    const authUser = await buildAuthUser({
      id: "u1",
      email: "a@b.test",
      fullName: "Admin",
      roleId: "admin",
      isActive: true,
    });
    assert.ok(isAdmin(authUser));
    const adminRole = DEFAULT_ROLES.find((r) => r.name === ROLE_KEYS.admin)!;
    for (const perm of adminRole.permissions) {
      assert.ok(hasPermission(authUser, perm), `admin lacks ${perm}`);
    }
  });

  await test("staff lacks user-management permissions", async () => {
    const staff = await buildAuthUser({
      id: "u2",
      email: "s@b.test",
      fullName: "Staff",
      roleId: "staff",
      isActive: true,
    });
    assert.ok(!isAdmin(staff));
    assert.ok(!hasPermission(staff, PERMISSIONS.usersCreate));
    assert.ok(!hasPermission(staff, PERMISSIONS.usersEdit));
    assert.ok(!hasPermission(staff, PERMISSIONS.usersDeactivate));
    assert.ok(hasPermission(staff, PERMISSIONS.ordersView));
    assert.ok(hasPermission(staff, PERMISSIONS.changeOwnPassword));
  });

  await test("hasAllPermissions / hasAnyPermissions", async () => {
    const staff = await buildAuthUser({
      id: "u3",
      email: "s3@b.test",
      fullName: "Staff",
      roleId: "staff",
      isActive: true,
    });
    assert.ok(hasAllPermissions(staff, [PERMISSIONS.ordersView, PERMISSIONS.ordersEdit]));
    assert.ok(!hasAllPermissions(staff, [PERMISSIONS.ordersView, PERMISSIONS.usersCreate]));
    assert.ok(hasAnyPermission(staff, [PERMISSIONS.usersCreate, PERMISSIONS.ordersEdit]));
    assert.ok(!hasAnyPermission(staff, [PERMISSIONS.usersCreate, PERMISSIONS.settingsEdit]));

    const inactive = await buildAuthUser({
      id: "u4",
      email: "i@b.test",
      fullName: "Inactive",
      roleId: "admin",
      isActive: false,
    });
    assert.ok(!hasPermission(inactive, PERMISSIONS.dashboard));
  });
});

describe("rate limit", () => {
  test("allows up to max then blocks", () => {
    resetRateLimit("rl:test");
    for (let i = 0; i < 10; i++) {
      assert.ok(rateLimit({ key: "rl:test", maxRequests: 10 }).allowed);
    }
    assert.ok(!rateLimit({ key: "rl:test", maxRequests: 10 }).allowed);
    resetRateLimit("rl:test");
    assert.ok(rateLimit({ key: "rl:test", maxRequests: 10 }).allowed);
  });
});

