/**
 * Imran Studio - User account management.
 *
 * Passwords are always handled as bcrypt hashes. Plain-text passwords are
 * never written to disk or logged.
 */

import { JsonStore } from "./store";
import { STORE_PATHS } from "./store";
import type {
  User,
  UserFormInput,
  UpdateUserInput,
  ChangePasswordInput,
} from "@/types/auth";
import { comparePassword, hashPassword, validatePassword } from "./crypto";
import { revokeAllUserSessions } from "./sessions";

export const userStore = new JsonStore<User>(STORE_PATHS.users, []);

/** Ensure a default admin user exists in the auth store (idempotent). */
export async function ensureDefaultUser(): Promise<void> {
  const existing = await userStore.list();
  const hasAdmin = existing.some((u) => u.email === "admin@imranstudio.example.com");
  if (hasAdmin) return;

  const passwordHash = await hashPassword("Admin@12345");
  const now = new Date().toISOString();
  const user: User = {
    id: "user_admin_default",
    email: "admin@imranstudio.example.com",
    passwordHash,
    fullName: "Studio Administrator",
    roleId: "admin",
    isActive: true,
    createdAt: now,
    updatedAt: now,
    failedLoginAttempts: 0,
  };
  await userStore.create(user);
}

/** Find a user by email. */
export async function findUserByEmail(email: string): Promise<User | undefined> {
  const users = await userStore.list();
  return users.find((u) => u.email.toLowerCase() === email.toLowerCase());
}

/** Find a user by id. */
export async function findUserById(id: string): Promise<User | undefined> {
  return userStore.get(id);
}

/** Authenticate a user by email + password. Returns the user or null. */
export async function authenticateUser(
  email: string,
  password: string,
): Promise<{ user: User } | { error: string }> {
  const user = await findUserByEmail(email);
  if (!user) {
    // Constant-ish fallback to mitigate timing enumeration: still hash.
    await comparePassword(password, "$2b$10$dummyhashfortiming.............");
    return { error: "Invalid email or password" };
  }

  if (!user.isActive) {
    return { error: "Account is deactivated. Contact an administrator." };
  }

  if (user.lockedUntil && new Date(user.lockedUntil) > new Date()) {
    return { error: "Account is temporarily locked due to failed login attempts." };
  }

  const passwordValid = await comparePassword(password, user.passwordHash);
  if (!passwordValid) {
    await incrementFailedAttempts(user.id);
    return { error: "Invalid email or password" };
  }

  // Successful login - reset failure state.
  await userStore.update(user.id, {
    failedLoginAttempts: 0,
    lockedUntil: undefined,
    lastLoginAt: new Date().toISOString(),
  });

  return { user };
}

/** Create a new user account. Admin-only operation. */
export async function createUserAccount(input: UserFormInput): Promise<User> {
  const existing = await findUserByEmail(input.email);
  if (existing) {
    throw new Error("A user with this email already exists");
  }

  const passwordCheck = validatePassword(input.password);
  if (!passwordCheck.valid) {
    throw new Error(passwordCheck.message);
  }

  const passwordHash = await hashPassword(input.password);
  const now = new Date().toISOString();
  const user: User = {
    id: `user_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`,
    email: input.email.toLowerCase(),
    passwordHash,
    fullName: input.fullName.trim(),
    roleId: input.roleId,
    isActive: input.isActive ?? true,
    createdAt: now,
    updatedAt: now,
    lastLoginAt: undefined,
    passwordChangedAt: now,
    failedLoginAttempts: 0,
  };
  return userStore.create(user);
}

/** Update a user's details. */
export async function updateUserAccount(
  id: string,
  patch: UpdateUserInput,
): Promise<User | null> {
  const user = await userStore.get(id);
  if (!user) return null;

  if (patch.email && patch.email !== user.email) {
    const existing = await findUserByEmail(patch.email);
    if (existing) throw new Error("A user with this email already exists");
  }

  const updates: Partial<User> = {};
  if (patch.email !== undefined) updates.email = patch.email.toLowerCase();
  if (patch.fullName !== undefined) updates.fullName = patch.fullName.trim();
  if (patch.roleId !== undefined) updates.roleId = patch.roleId;
  if (patch.isActive !== undefined) updates.isActive = patch.isActive;
  updates.updatedAt = new Date().toISOString();

  return userStore.update(id, updates);
}

/** Deactivate (soft disable) a user account. */
export async function deactivateUserAccount(id: string): Promise<boolean> {
  const user = await userStore.get(id);
  if (!user) return false;
  await userStore.update(id, { isActive: false, updatedAt: new Date().toISOString() });
  await revokeAllUserSessions(id);
  return true;
}

/** Change a user's password (requires current password). Invalidates all sessions. */
export async function changeUserPassword(
  id: string,
  input: ChangePasswordInput,
): Promise<void> {
  const user = await userStore.get(id);
  if (!user) throw new Error("User not found");

  const valid = await comparePassword(input.currentPassword, user.passwordHash);
  if (!valid) throw new Error("Current password is incorrect");

  const check = validatePassword(input.newPassword);
  if (!check.valid) throw new Error(check.message);

  if (await comparePassword(input.newPassword, user.passwordHash)) {
    throw new Error("New password must differ from the current password");
  }

  await applyPasswordChange(id, user, input.newPassword);
}

/** Reset a user's password without requiring the current password (reset flow). */
export async function resetUserPassword(id: string, newPassword: string): Promise<void> {
  const user = await userStore.get(id);
  if (!user) throw new Error("User not found");

  const check = validatePassword(newPassword);
  if (!check.valid) throw new Error(check.message);

  if (await comparePassword(newPassword, user.passwordHash)) {
    throw new Error("New password must differ from the current password");
  }

  await applyPasswordChange(id, user, newPassword);
}

async function applyPasswordChange(
  id: string,
  user: User,
  newPassword: string,
): Promise<void> {
  const passwordHash = await hashPassword(newPassword);
  await userStore.update(id, {
    passwordHash,
    passwordChangedAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    failedLoginAttempts: 0,
    lockedUntil: undefined,
  });
  await revokeAllUserSessions(id);
}

/** Record a failed login attempt and lock out if threshold reached. */
async function incrementFailedAttempts(userId: string): Promise<void> {
  const user = await userStore.get(userId);
  if (!user) return;
  const attempts = (user.failedLoginAttempts ?? 0) + 1;
  const updates: Partial<User> = { failedLoginAttempts: attempts };
  if (attempts >= 5) {
    updates.lockedUntil = new Date(Date.now() + 15 * 60 * 1000).toISOString();
  }
  await userStore.update(userId, updates);
}
