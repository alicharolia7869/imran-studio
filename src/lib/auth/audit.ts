/**
 * Imran Studio - Audit logging.
 *
 * Records security-relevant events (login, logout, role changes, account
 * changes, administrative actions). Never logs passwords, tokens, or sensitive
 * PII.
 */

import { JsonStore } from "./store";
import { STORE_PATHS } from "./store";
import type { AuditLog } from "@/types/auth";

export const auditStore = new JsonStore<AuditLog>(STORE_PATHS.auditLogs, []);

export type AuditAction =
  | "auth.login"
  | "auth.logout"
  | "auth.login_failed"
  | "auth.password_change"
  | "auth.password_reset"
  | "auth.account_created"
  | "auth.account_deactivated"
  | "auth.account_reactivated"
  | "auth.role_changed"
  | "auth.user_updated"
  | "auth.session_revoked"
  | "admin.action";

export async function writeAuditLog(input: {
  userId?: string;
  action: AuditAction;
  entityType: string;
  entityId?: string;
  metadata?: Record<string, unknown>;
  ip?: string;
  userAgent?: string;
}): Promise<void> {
  const log: AuditLog = {
    id: `audit_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`,
    userId: input.userId,
    action: input.action,
    entityType: input.entityType,
    entityId: input.entityId,
    metadata: input.metadata ?? {},
    ip: input.ip,
    userAgent: input.userAgent,
    createdAt: new Date().toISOString(),
  };
  await auditStore.create(log);
}

/** List recent audit logs, newest first. Optionally limit count. */
export async function listAuditLogs(limit = 100): Promise<AuditLog[]> {
  const logs = await auditStore.list();
  return logs
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, limit);
}
