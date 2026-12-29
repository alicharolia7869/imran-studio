"use strict";
/**
 * Customer order tracking service.
 *
 * Wraps the tracking API routes used by the admin dashboard to grant, inspect
 * and revoke customer tracking access, and by the public customer portal to
 * verify a tracking token and read the order view.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.trackingService = void 0;
const api_client_1 = require("@/lib/api-client");
function mapTrackingAccess(apiAccess) {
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
exports.trackingService = {
    async listAccess(filters) {
        const result = await api_client_1.trackingApi.listAccess(filters);
        return {
            accesses: (result.accesses || []).map(mapTrackingAccess),
            total: result.total ?? 0,
            page: result.page ?? 1,
            limit: result.limit ?? 20,
        };
    },
    async createAccess(input) {
        const access = await api_client_1.trackingApi.createAccess(input);
        return mapTrackingAccess(access);
    },
    async getAccess(id) {
        try {
            const access = await api_client_1.trackingApi.getAccess(id);
            return mapTrackingAccess(access);
        }
        catch {
            return null;
        }
    },
    async revokeAccess(id) {
        try {
            await api_client_1.trackingApi.revokeAccess(id);
            return true;
        }
        catch {
            return false;
        }
    },
    async getLogs(trackingAccessId) {
        const result = await api_client_1.trackingApi.getLogs(trackingAccessId);
        return (result.logs || []);
    },
    async verify(token) {
        try {
            return await api_client_1.trackingApi.verify(token);
        }
        catch {
            return null;
        }
    },
};
