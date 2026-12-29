"use strict";
/**
 * Imran Studio - Authentication & Authorization domain types.
 * Roles and permissions are configuration-driven (not hard-coded business
 * assumptions) so they can be adjusted once the client reviews the role model.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.SECURITY = exports.AUTH_STORAGE_KEYS = exports.DEFAULT_ROLES = exports.PERMISSIONS = exports.ROLE_KEYS = void 0;
exports.ROLE_KEYS = {
    admin: "admin",
    manager: "manager",
    staff: "staff",
    tailor: "tailor",
};
exports.PERMISSIONS = {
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
};
exports.DEFAULT_ROLES = [
    {
        name: exports.ROLE_KEYS.admin,
        displayName: "Admin",
        description: "Full application access.",
        permissions: [
            exports.PERMISSIONS.dashboard,
            exports.PERMISSIONS.customersView, exports.PERMISSIONS.customersCreate, exports.PERMISSIONS.customersEdit, exports.PERMISSIONS.customersDelete,
            exports.PERMISSIONS.measurementsView, exports.PERMISSIONS.measurementsCreate, exports.PERMISSIONS.measurementsEdit, exports.PERMISSIONS.measurementsDelete,
            exports.PERMISSIONS.ordersView, exports.PERMISSIONS.ordersCreate, exports.PERMISSIONS.ordersEdit, exports.PERMISSIONS.ordersDelete,
            exports.PERMISSIONS.deliveriesView, exports.PERMISSIONS.deliveriesCreate, exports.PERMISSIONS.deliveriesEdit,
            exports.PERMISSIONS.paymentsView, exports.PERMISSIONS.paymentsCreate, exports.PERMISSIONS.paymentsEdit,
            exports.PERMISSIONS.reportsView,
            exports.PERMISSIONS.settingsView, exports.PERMISSIONS.settingsEdit,
            exports.PERMISSIONS.usersView, exports.PERMISSIONS.usersCreate, exports.PERMISSIONS.usersEdit, exports.PERMISSIONS.usersDeactivate,
            exports.PERMISSIONS.changeOwnPassword,
        ],
        isSystem: true,
        isActive: true,
    },
    {
        name: exports.ROLE_KEYS.manager,
        displayName: "Manager",
        description: "View dashboard, manage customers/measurements/orders/deliveries, view payments & reports per permissions.",
        permissions: [
            exports.PERMISSIONS.dashboard,
            exports.PERMISSIONS.customersView, exports.PERMISSIONS.customersCreate, exports.PERMISSIONS.customersEdit,
            exports.PERMISSIONS.measurementsView, exports.PERMISSIONS.measurementsCreate, exports.PERMISSIONS.measurementsEdit,
            exports.PERMISSIONS.ordersView, exports.PERMISSIONS.ordersCreate, exports.PERMISSIONS.ordersEdit,
            exports.PERMISSIONS.deliveriesView, exports.PERMISSIONS.deliveriesCreate, exports.PERMISSIONS.deliveriesEdit,
            exports.PERMISSIONS.paymentsView,
            exports.PERMISSIONS.reportsView,
            exports.PERMISSIONS.settingsView,
            exports.PERMISSIONS.changeOwnPassword,
        ],
        isSystem: true,
        isActive: true,
    },
    {
        name: exports.ROLE_KEYS.staff,
        displayName: "Staff",
        description: "Access assigned operational modules. Update permitted order info. View relevant customers.",
        permissions: [
            exports.PERMISSIONS.dashboard,
            exports.PERMISSIONS.customersView,
            exports.PERMISSIONS.measurementsView,
            exports.PERMISSIONS.ordersView, exports.PERMISSIONS.ordersEdit,
            exports.PERMISSIONS.deliveriesView, exports.PERMISSIONS.deliveriesEdit,
            exports.PERMISSIONS.changeOwnPassword,
        ],
        isSystem: true,
        isActive: true,
    },
    {
        name: exports.ROLE_KEYS.tailor,
        displayName: "Tailor",
        description: "View assigned stitching orders. Update stitching progress. View measurements.",
        permissions: [
            exports.PERMISSIONS.dashboard,
            exports.PERMISSIONS.measurementsView,
            exports.PERMISSIONS.ordersView, exports.PERMISSIONS.ordersEdit,
            exports.PERMISSIONS.changeOwnPassword,
        ],
        isSystem: true,
        isActive: true,
    },
];
exports.AUTH_STORAGE_KEYS = {
    users: "auth_users",
    roles: "auth_roles",
    sessions: "auth_sessions",
    auditLogs: "auth_audit_logs",
    resetTokens: "auth_reset_tokens",
};
exports.SECURITY = {
    accessTokenTtlMs: 60 * 60 * 1000,
    sessionTtlMs: 8 * 60 * 60 * 1000,
    maxFailedAttempts: 5,
    lockoutMs: 15 * 60 * 1000,
    rateLimitWindowMs: 60 * 1000,
    rateLimitMaxRequests: 10,
    resetTokenTtlMs: 60 * 60 * 1000,
    bcryptSaltRounds: 10,
};
