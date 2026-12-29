/**
 * Imran Studio - Role & permission resolution.
 *
 * Roles are loaded from the file store, seeded with DEFAULT_ROLES on first
 * run. Permission checks are pure lookups against a user's role.
 */

import { JsonStore } from "./store";
import { STORE_PATHS } from "./store";
import type { Role, AuthUser, Permission } from "@/types/auth";
import { DEFAULT_ROLES, ROLE_KEYS } from "@/types/auth";

export const roleStore = new JsonStore<Role>(STORE_PATHS.roles, []);

/** Ensure default roles exist (idempotent). Safe to call on startup. */
export async function ensureDefaultRoles(): Promise<void> {
  const existing = await roleStore.list();
  if (existing.length > 0) return;
  const now = new Date().toISOString();
  const roles: Role[] = DEFAULT_ROLES.map((role, index) => ({
    ...role,
    id: `role_${index + 1}`,
    createdAt: now,
    updatedAt: now,
  }));
  await roleStore.replaceAll(roles);
}

/** List all roles. */
export async function listRoles(): Promise<Role[]> {
  await ensureDefaultRoles();
  return roleStore.list();
}

/** Get a role by id. */
export async function getRole(id: string): Promise<Role | undefined> {
  await ensureDefaultRoles();
  return roleStore.get(id);
}

/** Get a role by its stable name key (e.g. "admin"). */
export async function getRoleByName(name: string): Promise<Role | undefined> {
  await ensureDefaultRoles();
  const roles = await roleStore.list();
  return roles.find((r) => r.name === name);
}

/** Build an AuthUser (user + resolved role + permissions) from a User record. */
export async function buildAuthUser(user: {
  id: string;
  email: string;
  fullName: string;
  roleId: string;
  isActive: boolean;
}): Promise<AuthUser> {
  const role = (await getRoleById(user.roleId)) ?? {
    id: "role_unknown",
    name: ROLE_KEYS.staff,
    displayName: "Staff",
    description: "Fallback role",
    permissions: [],
    isSystem: false,
    isActive: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  return {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    role,
    isActive: user.isActive,
    permissions: role.isActive ? role.permissions : [],
  };
}

async function getRoleById(id: string): Promise<Role | undefined> {
  await ensureDefaultRoles();
  return roleStore.get(id);
}

/** Check whether an AuthUser holds a given permission. */
export function hasPermission(authUser: AuthUser, permission: Permission): boolean {
  if (!authUser.isActive) return false;
  return authUser.permissions.includes(permission);
}

/** Check whether an AuthUser holds all of the given permissions. */
export function hasAllPermissions(authUser: AuthUser, permissions: Permission[]): boolean {
  return permissions.every((p) => hasPermission(authUser, p));
}

/** Check whether an AuthUser holds any of the given permissions. */
export function hasAnyPermission(authUser: AuthUser, permissions: Permission[]): boolean {
  return permissions.some((p) => hasPermission(authUser, p));
}

/** Determine if the user is an admin (full access). */
export function isAdmin(authUser: AuthUser): boolean {
  return authUser.role.name === ROLE_KEYS.admin;
}
