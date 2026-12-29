"use strict";
/**
 * Notification Service - Data access layer for notifications.
 *
 * Notifications are generated from the same shared records used by every other
 * module (localStorage-backed), so the bell always matches the dashboard.
 * Deduplication keeps repeated page loads from flooding the list.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.notificationService = void 0;
const mockData_1 = require("@/data/mockData");
const data_store_1 = require("@/lib/data-store");
const STORAGE_KEY = data_store_1.STORAGE_KEYS.notifications;
const PREFERENCES_KEY = data_store_1.STORAGE_KEYS.notificationPreferences;
const LAST_CHECK_KEY = data_store_1.STORAGE_KEYS.notificationLastCheck;
const DEFAULT_PREFERENCES = {
    deliveryReminders: true,
    overdueDeliveryAlerts: true,
    paymentNotifications: true,
    orderStatusNotifications: true,
};
function getStoredNotifications() {
    return (0, data_store_1.uniqueById)((0, data_store_1.readList)(STORAGE_KEY, []));
}
function saveNotifications(notificationsList) {
    (0, data_store_1.writeList)(STORAGE_KEY, notificationsList);
}
function getStoredPreferences() {
    if (typeof window === "undefined")
        return { ...DEFAULT_PREFERENCES };
    const stored = window.localStorage.getItem(PREFERENCES_KEY);
    if (!stored)
        return { ...DEFAULT_PREFERENCES };
    try {
        return { ...DEFAULT_PREFERENCES, ...JSON.parse(stored) };
    }
    catch {
        return { ...DEFAULT_PREFERENCES };
    }
}
function savePreferences(preferences) {
    if (typeof window === "undefined")
        return;
    window.localStorage.setItem(PREFERENCES_KEY, JSON.stringify(preferences));
}
function getLastCheckTime() {
    if (typeof window === "undefined")
        return null;
    return window.localStorage.getItem(LAST_CHECK_KEY);
}
function setLastCheckTime(time) {
    if (typeof window === "undefined")
        return;
    window.localStorage.setItem(LAST_CHECK_KEY, time);
}
let notificationStore = getStoredNotifications();
function generateId() {
    return `notif_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}
function getPriorityForType(type) {
    switch (type) {
        case "delivery_overdue":
        case "order_ready_for_delivery":
            return "urgent";
        case "delivery_due_today":
        case "payment_received":
            return "high";
        case "delivery_due_tomorrow":
        case "pending_payment_reminder":
            return "medium";
        default:
            return "low";
    }
}
function formatAmount(amount) {
    return `₹${amount.toLocaleString("en-IN")}`;
}
function liveOrders() {
    return (0, data_store_1.uniqueById)((0, data_store_1.readList)(data_store_1.STORAGE_KEYS.orders, mockData_1.orders));
}
function liveCustomers() {
    return (0, data_store_1.uniqueById)((0, data_store_1.readList)(data_store_1.STORAGE_KEYS.customers, mockData_1.customers));
}
function livePayments() {
    return (0, data_store_1.uniqueById)((0, data_store_1.readList)(data_store_1.STORAGE_KEYS.payments, mockData_1.payments));
}
exports.notificationService = {
    async list() {
        await new Promise((r) => setTimeout(r, 200));
        notificationStore = getStoredNotifications();
        return [...notificationStore].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    },
    async get(id) {
        await new Promise((r) => setTimeout(r, 100));
        notificationStore = getStoredNotifications();
        return notificationStore.find((n) => n.id === id);
    },
    async getUnreadCount() {
        await new Promise((r) => setTimeout(r, 100));
        notificationStore = getStoredNotifications();
        return notificationStore.filter((n) => !n.isRead).length;
    },
    async create(notification) {
        await new Promise((r) => setTimeout(r, 200));
        notificationStore = getStoredNotifications();
        const newNotification = {
            ...notification,
            priority: notification.priority || getPriorityForType(notification.type),
            id: generateId(),
            isRead: false,
            createdAt: new Date().toISOString(),
        };
        notificationStore.unshift(newNotification);
        saveNotifications(notificationStore);
        return newNotification;
    },
    async markAsRead(id) {
        await new Promise((r) => setTimeout(r, 200));
        notificationStore = getStoredNotifications();
        const idx = notificationStore.findIndex((n) => n.id === id);
        if (idx === -1)
            return null;
        notificationStore[idx] = {
            ...notificationStore[idx],
            isRead: true,
            readAt: new Date().toISOString(),
        };
        saveNotifications(notificationStore);
        return notificationStore[idx];
    },
    async markAllAsRead() {
        await new Promise((r) => setTimeout(r, 200));
        notificationStore = getStoredNotifications();
        let count = 0;
        notificationStore = notificationStore.map((n) => {
            if (!n.isRead) {
                count++;
                return { ...n, isRead: true, readAt: new Date().toISOString() };
            }
            return n;
        });
        saveNotifications(notificationStore);
        return count;
    },
    async clear(id) {
        await new Promise((r) => setTimeout(r, 200));
        notificationStore = getStoredNotifications();
        const idx = notificationStore.findIndex((n) => n.id === id);
        if (idx === -1)
            return false;
        notificationStore.splice(idx, 1);
        saveNotifications(notificationStore);
        return true;
    },
    async clearAll() {
        await new Promise((r) => setTimeout(r, 200));
        notificationStore = [];
        saveNotifications(notificationStore);
    },
    async getPreferences() {
        await new Promise((r) => setTimeout(r, 100));
        return getStoredPreferences();
    },
    async updatePreferences(preferences) {
        await new Promise((r) => setTimeout(r, 200));
        const updated = { ...getStoredPreferences(), ...preferences };
        savePreferences(updated);
        return updated;
    },
    /** Generate notifications from the live shared records, skipping duplicates. */
    async generateSmartNotifications() {
        notificationStore = getStoredNotifications();
        const prefs = getStoredPreferences();
        const now = new Date();
        const today = (0, data_store_1.toDateKey)(now);
        const tomorrowDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
        const tomorrow = (0, data_store_1.toDateKey)(tomorrowDate);
        const orders = liveOrders();
        const customers = liveCustomers();
        const payments = livePayments();
        const newNotifications = [];
        const exists = (type, relatedId) => notificationStore.some((n) => n.type === type &&
            (n.relatedOrderId === relatedId ||
                n.relatedCustomerId === relatedId ||
                n.relatedPaymentId === relatedId));
        const activeOrders = orders.filter((order) => order.status !== "delivered" && order.status !== "cancelled");
        const customerName = (customerId) => customers.find((customer) => customer.id === customerId)?.fullName || "Unknown Customer";
        // 1. Delivery due today / tomorrow / overdue
        if (prefs.deliveryReminders) {
            for (const order of activeOrders) {
                const expectedKey = (0, data_store_1.toDateKey)(order.expectedDelivery);
                if (expectedKey === today && !exists("delivery_due_today", order.id)) {
                    newNotifications.push({
                        id: generateId(),
                        type: "delivery_due_today",
                        title: "Delivery Due Today",
                        message: `Order ${order.orderNumber} for ${customerName(order.customerId)} is due for delivery today.`,
                        priority: "high",
                        isRead: false,
                        createdAt: new Date().toISOString(),
                        relatedOrderId: order.id,
                        relatedCustomerId: order.customerId,
                    });
                }
                else if (expectedKey === tomorrow && !exists("delivery_due_tomorrow", order.id)) {
                    newNotifications.push({
                        id: generateId(),
                        type: "delivery_due_tomorrow",
                        title: "Delivery Due Tomorrow",
                        message: `Order ${order.orderNumber} for ${customerName(order.customerId)} is due for delivery tomorrow.`,
                        priority: "medium",
                        isRead: false,
                        createdAt: new Date().toISOString(),
                        relatedOrderId: order.id,
                        relatedCustomerId: order.customerId,
                    });
                }
            }
        }
        if (prefs.overdueDeliveryAlerts) {
            for (const order of activeOrders) {
                const expected = new Date(order.expectedDelivery);
                if (!Number.isNaN(expected.getTime()) && (0, data_store_1.toDateKey)(expected) < today && !exists("delivery_overdue", order.id)) {
                    const daysOverdue = Math.max(1, Math.ceil((now.getTime() - expected.getTime()) / (1000 * 60 * 60 * 24)));
                    newNotifications.push({
                        id: generateId(),
                        type: "delivery_overdue",
                        title: "Overdue Delivery",
                        message: `Order ${order.orderNumber} for ${customerName(order.customerId)} is ${daysOverdue} day(s) overdue.`,
                        priority: "urgent",
                        isRead: false,
                        createdAt: new Date().toISOString(),
                        relatedOrderId: order.id,
                        relatedCustomerId: order.customerId,
                    });
                }
            }
        }
        // 2. Orders ready for delivery
        if (prefs.orderStatusNotifications) {
            for (const order of orders) {
                if (order.status === "ready" && !exists("order_ready_for_delivery", order.id)) {
                    newNotifications.push({
                        id: generateId(),
                        type: "order_ready_for_delivery",
                        title: "Order Ready for Delivery",
                        message: `Order ${order.orderNumber} for ${customerName(order.customerId)} is ready for delivery.`,
                        priority: "urgent",
                        isRead: false,
                        createdAt: new Date().toISOString(),
                        relatedOrderId: order.id,
                        relatedCustomerId: order.customerId,
                    });
                }
            }
        }
        // 3. New customers registered today
        if (prefs.orderStatusNotifications) {
            for (const customer of customers) {
                if ((0, data_store_1.toDateKey)(customer.createdAt) === today && !exists("new_customer", customer.id)) {
                    newNotifications.push({
                        id: generateId(),
                        type: "new_customer",
                        title: "New Customer Registered",
                        message: `${customer.fullName} (${customer.phone}) has been added as a new customer.`,
                        priority: "low",
                        isRead: false,
                        createdAt: new Date().toISOString(),
                        relatedCustomerId: customer.id,
                    });
                }
            }
        }
        // 4. New orders created today
        if (prefs.orderStatusNotifications) {
            for (const order of orders) {
                if ((0, data_store_1.toDateKey)(order.createdAt) === today && !exists("new_order", order.id)) {
                    newNotifications.push({
                        id: generateId(),
                        type: "new_order",
                        title: "New Order Created",
                        message: `New order ${order.orderNumber} (${order.garmentType}) created for ${customerName(order.customerId)}.`,
                        priority: "low",
                        isRead: false,
                        createdAt: new Date().toISOString(),
                        relatedOrderId: order.id,
                        relatedCustomerId: order.customerId,
                    });
                }
            }
        }
        // 5. Payments received today
        if (prefs.paymentNotifications) {
            for (const payment of payments) {
                if ((0, data_store_1.toDateKey)(payment.paidAt) === today && !payment.isRefunded && !exists("payment_received", payment.id)) {
                    newNotifications.push({
                        id: generateId(),
                        type: "payment_received",
                        title: "Payment Received",
                        message: `${formatAmount(payment.amount)} received for order ${payment.orderNumber} via ${payment.method}.`,
                        priority: "high",
                        isRead: false,
                        createdAt: new Date().toISOString(),
                        relatedPaymentId: payment.id,
                        relatedOrderId: payment.orderId,
                    });
                }
            }
        }
        // 6. Pending payment reminders (balance outstanding 7+ days)
        if (prefs.paymentNotifications) {
            for (const order of orders) {
                if (order.totalAmount > 0 && order.outstanding > 0 && order.status !== "cancelled") {
                    const age = Math.ceil((now.getTime() - new Date(order.createdAt).getTime()) / (1000 * 60 * 60 * 24));
                    if (age >= 7 && !exists("pending_payment_reminder", order.id)) {
                        newNotifications.push({
                            id: generateId(),
                            type: "pending_payment_reminder",
                            title: "Pending Payment Reminder",
                            message: `Order ${order.orderNumber} for ${customerName(order.customerId)} has ${formatAmount(order.outstanding)} outstanding.`,
                            priority: "medium",
                            isRead: false,
                            createdAt: new Date().toISOString(),
                            relatedOrderId: order.id,
                            relatedCustomerId: order.customerId,
                        });
                    }
                }
            }
        }
        if (newNotifications.length > 0) {
            notificationStore = [...newNotifications, ...notificationStore];
            saveNotifications(notificationStore);
        }
        setLastCheckTime(now.toISOString());
        return newNotifications;
    },
    /** Initialize notifications on app load (throttled to once per hour). */
    async initialize() {
        const lastCheck = getLastCheckTime();
        const now = new Date();
        const shouldGenerate = !lastCheck || now.getTime() - new Date(lastCheck).getTime() > 3600000;
        if (shouldGenerate) {
            return this.generateSmartNotifications();
        }
        return this.list();
    },
};
