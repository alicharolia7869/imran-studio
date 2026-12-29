"use strict";
/**
 * Shared data-store helpers.
 *
 * Every module (customers, measurements, orders, payments, deliveries,
 * notifications, reports) reads and writes the same localStorage records
 * through these helpers, so derived values such as payment status are always
 * calculated from the shared records instead of being stored twice.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.ALL_DEMO_STORAGE_KEYS = exports.STORAGE_KEYS = void 0;
exports.isBrowser = isBrowser;
exports.readList = readList;
exports.writeList = writeList;
exports.uniqueById = uniqueById;
exports.toDateKey = toDateKey;
exports.deriveOrderPayments = deriveOrderPayments;
exports.withDerivedPayments = withDerivedPayments;
exports.recalculateOrderRecord = recalculateOrderRecord;
exports.STORAGE_KEYS = {
    customers: "imran-studio-customers",
    measurements: "imran-studio-measurements",
    orders: "imran-studio-orders",
    payments: "imran-studio-payments",
    deliveries: "imran-studio-deliveries",
    notifications: "imran-studio-notifications",
    notificationPreferences: "imran-studio-notification-preferences",
    notificationLastCheck: "imran-studio-last-notification-check",
    demoMeta: "imran-studio-demo-meta",
    customerCommunicationPreferences: "imran-studio-customer-comm-prefs",
    whatsappNotificationLogs: "imran-studio-whatsapp-logs",
    whatsappSettings: "imran-studio-whatsapp-settings",
};
exports.ALL_DEMO_STORAGE_KEYS = Object.values(exports.STORAGE_KEYS);
function isBrowser() {
    return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}
function readList(key, seed) {
    if (!isBrowser())
        return [...seed];
    const stored = window.localStorage.getItem(key);
    if (!stored)
        return [...seed];
    try {
        const parsed = JSON.parse(stored);
        return Array.isArray(parsed) ? parsed : [...seed];
    }
    catch {
        return [...seed];
    }
}
function writeList(key, items) {
    if (!isBrowser())
        return;
    window.localStorage.setItem(key, JSON.stringify(items));
}
function uniqueById(items) {
    const seen = new Set();
    return items.filter((item) => {
        if (!item || !item.id || seen.has(item.id))
            return false;
        seen.add(item.id);
        return true;
    });
}
/** Local calendar key (YYYY-MM-DD) without UTC shifting. */
function toDateKey(value) {
    const date = typeof value === "string" ? new Date(value) : value;
    if (Number.isNaN(date.getTime()))
        return "";
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
}
/** Payment totals for a single order, ignoring refunded payments. */
function deriveOrderPayments(order, payments) {
    const totalPaid = payments
        .filter((payment) => payment.orderId === order.id && !payment.isRefunded)
        .reduce((sum, payment) => sum + payment.amount, 0);
    // A cancelled order can never carry a collectable balance. Any advance that
    // was taken is expected to be refunded and stays visible in payment history.
    if (order.status === "cancelled") {
        return { totalPaid, outstanding: 0, paymentStatus: totalPaid > 0 ? "refunded" : "unpaid" };
    }
    const outstanding = Math.max(0, order.totalAmount - totalPaid);
    let paymentStatus = "unpaid";
    if (totalPaid >= order.totalAmount - 0.01 && order.totalAmount > 0) {
        paymentStatus = "paid";
    }
    else if (totalPaid > 0.01) {
        paymentStatus = "partial";
    }
    return { totalPaid, outstanding, paymentStatus };
}
/** Recalculate the stored payment fields for every order from payment records. */
function withDerivedPayments(orders, payments) {
    return orders.map((order) => {
        const derived = deriveOrderPayments(order, payments);
        return { ...order, ...derived };
    });
}
function recalculateOrderRecord(orderId, orders, payments) {
    const index = orders.findIndex((order) => order.id === orderId);
    if (index === -1)
        return null;
    const order = orders[index];
    const updated = {
        ...order,
        ...deriveOrderPayments(order, payments),
        updatedAt: new Date().toISOString(),
    };
    orders[index] = updated;
    return updated;
}
