"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.trackingApi = exports.settingsApi = exports.garmentCategoriesApi = exports.dashboardApi = exports.deliveriesApi = exports.paymentsApi = exports.ordersApi = exports.measurementsApi = exports.customersApi = void 0;
exports.handleApiError = handleApiError;
const API_BASE = "/api";
async function request(endpoint, options) {
    const url = `${API_BASE}${endpoint}`;
    const response = await fetch(url, {
        headers: {
            "Content-Type": "application/json",
            ...options?.headers,
        },
        ...options,
    });
    const data = await response.json();
    if (!response.ok) {
        throw new Error(data.error?.message || `API error: ${response.status}`);
    }
    return data.data || data;
}
// Customers API
exports.customersApi = {
    list: (params) => {
        const searchParams = new URLSearchParams();
        if (params?.search)
            searchParams.set("search", params.search);
        if (params?.isActive !== undefined)
            searchParams.set("isActive", String(params.isActive));
        if (params?.page)
            searchParams.set("page", String(params.page));
        if (params?.limit)
            searchParams.set("limit", String(params.limit));
        return request(`/customers?${searchParams.toString()}`);
    },
    get: (id) => request(`/customers/${id}`),
    create: (data) => request("/customers", { method: "POST", body: JSON.stringify(data) }),
    update: (id, data) => request(`/customers/${id}`, { method: "PUT", body: JSON.stringify(data) }),
    delete: (id) => request(`/customers/${id}`, { method: "DELETE" }),
};
// Measurements API
exports.measurementsApi = {
    list: (params) => {
        const searchParams = new URLSearchParams();
        if (params?.customerId)
            searchParams.set("customerId", params.customerId);
        if (params?.garmentType)
            searchParams.set("garmentType", params.garmentType);
        if (params?.search)
            searchParams.set("search", params.search);
        if (params?.page)
            searchParams.set("page", String(params.page));
        if (params?.limit)
            searchParams.set("limit", String(params.limit));
        return request(`/measurements?${searchParams.toString()}`);
    },
    get: (id) => request(`/measurements/${id}`),
    create: (data) => request("/measurements", { method: "POST", body: JSON.stringify(data) }),
    update: (id, data) => request(`/measurements/${id}`, { method: "PUT", body: JSON.stringify(data) }),
    delete: (id) => request(`/measurements/${id}`, { method: "DELETE" }),
    history: (id) => request(`/measurements/${id}/history`),
};
// Orders API
exports.ordersApi = {
    list: (params) => {
        const searchParams = new URLSearchParams();
        if (params?.customerId)
            searchParams.set("customerId", params.customerId);
        if (params?.status)
            searchParams.set("status", params.status);
        if (params?.garmentType)
            searchParams.set("garmentType", params.garmentType);
        if (params?.search)
            searchParams.set("search", params.search);
        if (params?.overdueOnly)
            searchParams.set("overdueOnly", "true");
        if (params?.dateFrom)
            searchParams.set("dateFrom", params.dateFrom);
        if (params?.dateTo)
            searchParams.set("dateTo", params.dateTo);
        if (params?.page)
            searchParams.set("page", String(params.page));
        if (params?.limit)
            searchParams.set("limit", String(params.limit));
        if (params?.sortBy)
            searchParams.set("sortBy", params.sortBy);
        if (params?.sortDir)
            searchParams.set("sortDir", params.sortDir);
        return request(`/orders?${searchParams.toString()}`);
    },
    get: (id) => request(`/orders/${id}`),
    create: (data) => request("/orders", { method: "POST", body: JSON.stringify(data) }),
    update: (id, data) => request(`/orders/${id}`, { method: "PUT", body: JSON.stringify(data) }),
    delete: (id) => request(`/orders/${id}`, { method: "DELETE" }),
    updateStatus: (id, status, reason, changedBy) => request(`/orders/${id}/status`, { method: "PATCH", body: JSON.stringify({ status, reason, changedBy }) }),
    payments: {
        list: (orderId) => request(`/orders/${orderId}/payments`),
        create: (orderId, data) => request(`/orders/${orderId}/payments`, { method: "POST", body: JSON.stringify(data) }),
    },
};
// Payments API
exports.paymentsApi = {
    list: (params) => {
        const searchParams = new URLSearchParams();
        if (params?.orderId)
            searchParams.set("orderId", params.orderId);
        if (params?.method)
            searchParams.set("method", params.method);
        if (params?.paymentType)
            searchParams.set("paymentType", params.paymentType);
        if (params?.page)
            searchParams.set("page", String(params.page));
        if (params?.limit)
            searchParams.set("limit", String(params.limit));
        return request(`/payments?${searchParams.toString()}`);
    },
    get: (id) => request(`/payments/${id}`),
    refund: (id) => request(`/payments/${id}/refund`, { method: "POST" }),
};
// Deliveries API
exports.deliveriesApi = {
    list: (params) => {
        const searchParams = new URLSearchParams();
        if (params?.status)
            searchParams.set("status", params.status);
        if (params?.orderId)
            searchParams.set("orderId", params.orderId);
        if (params?.page)
            searchParams.set("page", String(params.page));
        if (params?.limit)
            searchParams.set("limit", String(params.limit));
        return request(`/deliveries?${searchParams.toString()}`);
    },
    get: (id) => request(`/deliveries/${id}`),
    create: (data) => request("/deliveries", { method: "POST", body: JSON.stringify(data) }),
    update: (id, data) => request(`/deliveries/${id}`, { method: "PUT", body: JSON.stringify(data) }),
    markDelivered: (id, deliveredAt) => request(`/deliveries/${id}/status`, { method: "PATCH", body: JSON.stringify({ deliveredAt }) }),
};
// Dashboard API
exports.dashboardApi = {
    getStats: () => request("/dashboard/stats"),
};
// Garment Categories API
exports.garmentCategoriesApi = {
    list: () => request("/garment-categories"),
    create: (data) => request("/garment-categories", { method: "POST", body: JSON.stringify(data) }),
};
// Settings API
exports.settingsApi = {
    getBusiness: () => request("/settings/business"),
    updateBusiness: (data) => request("/settings/business", { method: "PUT", body: JSON.stringify(data) }),
};
// Tracking API (customer order tracking portal)
exports.trackingApi = {
    listAccess: (params) => {
        const searchParams = new URLSearchParams();
        if (params?.orderId)
            searchParams.set("orderId", params.orderId);
        if (params?.customerId)
            searchParams.set("customerId", params.customerId);
        if (params?.page)
            searchParams.set("page", String(params.page));
        if (params?.limit)
            searchParams.set("limit", String(params.limit));
        return request(`/tracking/access?${searchParams.toString()}`);
    },
    createAccess: (data) => request("/tracking/access", { method: "POST", body: JSON.stringify(data) }),
    getAccess: (id) => request(`/tracking/access/${id}`),
    revokeAccess: (id) => request(`/tracking/access/${id}`, { method: "DELETE" }),
    getLogs: (trackingAccessId) => request(`/tracking/access/${trackingAccessId}/logs`),
    verify: (token) => request(`/tracking/verify/${token}`),
};
// Error handling helper
function handleApiError(error) {
    if (error instanceof Error)
        return error.message;
    return "An unexpected error occurred";
}
