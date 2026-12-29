/**
 * Customer order tracking service.
 *
 * Wraps the tracking API routes used by the admin dashboard to grant, inspect
 * and revoke customer tracking access, and by the public customer portal to
 * verify a tracking token and read the order view.
 */

import { trackingApi } from "@/lib/api-client";
import type { CreateTrackingAccessInput, CustomerOrderView, OrderTrackingAccess } from "@/types";

interface TrackingAccessRow {
  id: string;
  order_id: string;
  customer_id: string;
  token: string;
  expires_at: string;
  revoked_at: string | null;
  access_count: number;
  last_accessed_at: string | null;
  ip: string | null;
  user_agent: string | null;
  created_at: string;
  updated_at: string;
}

interface TrackingAccessLogRow {
  id: string;
  tracking_access_id: string;
  order_id: string;
  customer_id: string;
  accessed_at: string;
  ip: string | null;
  user_agent: string | null;
  success: boolean;
}

function mapTrackingAccess(apiAccess: TrackingAccessRow): OrderTrackingAccess {
  return {
    id: apiAccess.id,
    orderId: apiAccess.order_id,
    customerId: apiAccess.customer_id,
    token: apiAccess.token,
    expiresAt: apiAccess.expires_at,
    revokedAt: apiAccess.revoked_at ?? null,
    accessCount: apiAccess.access_count ?? 0,
    lastAccessedAt: apiAccess.last_accessed_at ?? null,
    ip: apiAccess.ip ?? null,
    userAgent: apiAccess.user_agent ?? null,
    createdAt: apiAccess.created_at,
    updatedAt: apiAccess.updated_at,
  };
}

export const trackingService = {
  async listAccess(filters?: {
    orderId?: string;
    customerId?: string;
    page?: number;
    limit?: number;
  }): Promise<{ accesses: OrderTrackingAccess[]; total: number; page: number; limit: number }> {
    const result = await trackingApi.listAccess(filters);
    return {
      accesses: (result.accesses || []).map(mapTrackingAccess),
      total: result.total ?? 0,
      page: result.page ?? 1,
      limit: result.limit ?? 20,
    };
  },

  async createAccess(input: CreateTrackingAccessInput): Promise<OrderTrackingAccess> {
    const access = await trackingApi.createAccess(input as unknown as Record<string, unknown>);
    return mapTrackingAccess(access as TrackingAccessRow);
  },

  async getAccess(id: string): Promise<OrderTrackingAccess | null> {
    try {
      const access = await trackingApi.getAccess(id);
      return mapTrackingAccess(access);
    } catch {
      return null;
    }
  },

  async revokeAccess(id: string): Promise<boolean> {
    try {
      await trackingApi.revokeAccess(id);
      return true;
    } catch {
      return false;
    }
  },

  async getLogs(trackingAccessId: string): Promise<TrackingAccessLogRow[]> {
    const result = await trackingApi.getLogs(trackingAccessId);
    return (result.logs || []) as TrackingAccessLogRow[];
  },

  async verify(token: string): Promise<CustomerOrderView | null> {
    try {
      return await trackingApi.verify(token);
    } catch {
      return null;
    }
  },
};
