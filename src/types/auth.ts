/**
 * Imran Studio - Authentication & Authorization domain types.
 * Roles and permissions are configuration-driven (not hard-coded business
 * assumptions) so they can be adjusted once the client reviews the role model.
 */

export type RoleId = string;
export type UserId = string;
export type SessionId = string;
export type Permission = string;

export interface Role {
  id: RoleId;
  name: string;
  displayName: string;
  description: string;
  permissions: Permission[];
  isSystem: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface User {
  id: UserId;
  email: string;
  passwordHash: string;
  fullName: string;
  roleId: RoleId;
  isActive: boolean;
  emailVerifiedAt?: string;
  createdAt: string;
  updatedAt: string;
  lastLoginAt?: string;
  passwordChangedAt?: string;
  failedLoginAttempts: number;
  lockedUntil?: string;
}

export interface UserFormInput {
  email: string;
  password: string;
  fullName: string;
  roleId: RoleId;
  isActive?: boolean;
}

export interface UpdateUserInput {
  email?: string;
  fullName?: string;
  roleId?: RoleId;
  isActive?: boolean;
}

export interface ChangePasswordInput {
  currentPassword: string;
  newPassword: string;
}

export interface ResetPasswordInput {
  token: string;
  newPassword: string;
}

export interface ForgotPasswordInput {
  email: string;
}

export interface Session {
  id: SessionId;
  userId: UserId;
  tokenHash: string;
  expiresAt: string;
  createdAt: string;
  ip?: string;
  userAgent?: string;
  isRevoked: boolean;
}

export interface AuditLog {
  id: string;
  userId?: UserId;
  action: string;
  entityType: string;
  entityId?: string;
  metadata: Record<string, unknown>;
  ip?: string;
  userAgent?: string;
  createdAt: string;
}

export interface AuthUser {
  id: UserId;
  email: string;
  fullName: string;
  role: Role;
  isActive: boolean;
  permissions: Permission[];
}

export interface LoginResult {
  user: AuthUser;
  sessionId: SessionId;
  accessToken: string;
  expiresAt: string;
}

export interface PermissionCheck {
  allowed: boolean;
  reason?: string;
}

export const ROLE_KEYS = {
  admin: "admin",
  manager: "manager",
  staff: "staff",
  tailor: "tailor",
} as const;

export const PERMISSIONS = {
  dashboard: "dashboard:view",
  customersView: "customers:view",
  customersCreate: "customers:create",
  customersEdit: "customers:edit",
  customersDelete: "customers:delete",
  measurementsView: "measurements:view",
  measurementsCreate: "measurements:create",
  measurementsEdit: "measurements:edit",
  measurementsDelete: "measurements:delete",
  ordersView: "orders:view",
  ordersCreate: "orders:create",
  ordersEdit: "orders:edit",
  ordersDelete: "orders:delete",
  deliveriesView: "deliveries:view",
  deliveriesCreate: "deliveries:create",
  deliveriesEdit: "deliveries:edit",
  paymentsView: "payments:view",
  paymentsCreate: "payments:create",
  paymentsEdit: "payments:edit",
  reportsView: "reports:view",
  settingsView: "settings:view",
  settingsEdit: "settings:edit",
  usersView: "users:view",
  usersCreate: "users:create",
  usersEdit: "users:edit",
  usersDeactivate: "users:deactivate",
  changeOwnPassword: "auth:changeOwnPassword",
} as const;

export const DEFAULT_ROLES: Omit<Role, "id" | "createdAt" | "updatedAt">[] = [
  {
    name: ROLE_KEYS.admin,
    displayName: "Admin",
    description: "Full application access.",
    permissions: [
      PERMISSIONS.dashboard,
      PERMISSIONS.customersView, PERMISSIONS.customersCreate, PERMISSIONS.customersEdit, PERMISSIONS.customersDelete,
      PERMISSIONS.measurementsView, PERMISSIONS.measurementsCreate, PERMISSIONS.measurementsEdit, PERMISSIONS.measurementsDelete,
      PERMISSIONS.ordersView, PERMISSIONS.ordersCreate, PERMISSIONS.ordersEdit, PERMISSIONS.ordersDelete,
      PERMISSIONS.deliveriesView, PERMISSIONS.deliveriesCreate, PERMISSIONS.deliveriesEdit,
      PERMISSIONS.paymentsView, PERMISSIONS.paymentsCreate, PERMISSIONS.paymentsEdit,
      PERMISSIONS.reportsView,
      PERMISSIONS.settingsView, PERMISSIONS.settingsEdit,
      PERMISSIONS.usersView, PERMISSIONS.usersCreate, PERMISSIONS.usersEdit, PERMISSIONS.usersDeactivate,
      PERMISSIONS.changeOwnPassword,
    ],
    isSystem: true,
    isActive: true,
  },
  {
    name: ROLE_KEYS.manager,
    displayName: "Manager",
    description: "View dashboard, manage customers/measurements/orders/deliveries, view payments & reports per permissions.",
    permissions: [
      PERMISSIONS.dashboard,
      PERMISSIONS.customersView, PERMISSIONS.customersCreate, PERMISSIONS.customersEdit,
      PERMISSIONS.measurementsView, PERMISSIONS.measurementsCreate, PERMISSIONS.measurementsEdit,
      PERMISSIONS.ordersView, PERMISSIONS.ordersCreate, PERMISSIONS.ordersEdit,
      PERMISSIONS.deliveriesView, PERMISSIONS.deliveriesCreate, PERMISSIONS.deliveriesEdit,
      PERMISSIONS.paymentsView,
      PERMISSIONS.reportsView,
      PERMISSIONS.settingsView,
      PERMISSIONS.changeOwnPassword,
    ],
    isSystem: true,
    isActive: true,
  },
  {
    name: ROLE_KEYS.staff,
    displayName: "Staff",
    description: "Access assigned operational modules. Update permitted order info. View relevant customers.",
    permissions: [
      PERMISSIONS.dashboard,
      PERMISSIONS.customersView,
      PERMISSIONS.measurementsView,
      PERMISSIONS.ordersView, PERMISSIONS.ordersEdit,
      PERMISSIONS.deliveriesView, PERMISSIONS.deliveriesEdit,
      PERMISSIONS.changeOwnPassword,
    ],
    isSystem: true,
    isActive: true,
  },
  {
    name: ROLE_KEYS.tailor,
    displayName: "Tailor",
    description: "View assigned stitching orders. Update stitching progress. View measurements.",
    permissions: [
      PERMISSIONS.dashboard,
      PERMISSIONS.measurementsView,
      PERMISSIONS.ordersView, PERMISSIONS.ordersEdit,
      PERMISSIONS.changeOwnPassword,
    ],
    isSystem: true,
    isActive: true,
  },
] as const;

export interface RateLimitEntry {
  key: string;
  count: number;
  windowStart: number;
  blockedUntil?: number;
}

export const AUTH_STORAGE_KEYS = {
  users: "auth_users",
  roles: "auth_roles",
  sessions: "auth_sessions",
  auditLogs: "auth_audit_logs",
  resetTokens: "auth_reset_tokens",
} as const;

export const SECURITY = {
  accessTokenTtlMs: 60 * 60 * 1000,
  sessionTtlMs: 8 * 60 * 60 * 1000,
  maxFailedAttempts: 5,
  lockoutMs: 15 * 60 * 1000,
  rateLimitWindowMs: 60 * 1000,
  rateLimitMaxRequests: 10,
  resetTokenTtlMs: 60 * 60 * 1000,
  bcryptSaltRounds: 10,
} as const;


