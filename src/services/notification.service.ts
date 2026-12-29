/**
 * Notification Service - Data access layer for notifications.
 *
 * Notifications are generated from the same shared records used by every other
 * module (localStorage-backed), so the bell always matches the dashboard.
 * Deduplication keeps repeated page loads from flooding the list.
 */

import { customers as seedCustomers, orders as seedOrders, payments as seedPayments } from "@/data/mockData";
import { readList, writeList, uniqueById, toDateKey, STORAGE_KEYS } from "@/lib/data-store";
import type { Customer, Notification, NotificationType, NotificationPreferences, NotificationPriority } from "@/types";
import type { Order } from "@/types/order";
import type { Payment } from "@/types/payment";

const STORAGE_KEY = STORAGE_KEYS.notifications;
const PREFERENCES_KEY = STORAGE_KEYS.notificationPreferences;
const LAST_CHECK_KEY = STORAGE_KEYS.notificationLastCheck;

const DEFAULT_PREFERENCES: NotificationPreferences = {
  deliveryReminders: true,
  overdueDeliveryAlerts: true,
  paymentNotifications: true,
  orderStatusNotifications: true,
};

function getStoredNotifications(): Notification[] {
  return uniqueById(readList<Notification>(STORAGE_KEY, []));
}

function saveNotifications(notificationsList: Notification[]): void {
  writeList(STORAGE_KEY, notificationsList);
}

function getStoredPreferences(): NotificationPreferences {
  if (typeof window === "undefined") return { ...DEFAULT_PREFERENCES };
  const stored = window.localStorage.getItem(PREFERENCES_KEY);
  if (!stored) return { ...DEFAULT_PREFERENCES };
  try {
    return { ...DEFAULT_PREFERENCES, ...JSON.parse(stored) };
  } catch {
    return { ...DEFAULT_PREFERENCES };
  }
}

function savePreferences(preferences: NotificationPreferences): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(PREFERENCES_KEY, JSON.stringify(preferences));
}

function getLastCheckTime(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(LAST_CHECK_KEY);
}

function setLastCheckTime(time: string): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(LAST_CHECK_KEY, time);
}

let notificationStore = getStoredNotifications();

function generateId(): string {
  return `notif_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

function getPriorityForType(type: NotificationType): NotificationPriority {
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

function formatAmount(amount: number): string {
  return `₹${amount.toLocaleString("en-IN")}`;
}

function liveOrders(): Order[] {
  return uniqueById(readList<Order>(STORAGE_KEYS.orders, seedOrders));
}

function liveCustomers(): Customer[] {
  return uniqueById(readList<Customer>(STORAGE_KEYS.customers, seedCustomers));
}

function livePayments(): Payment[] {
  return uniqueById(readList<Payment>(STORAGE_KEYS.payments, seedPayments));
}

export const notificationService = {
  async list(): Promise<Notification[]> {
    await new Promise((r) => setTimeout(r, 200));
    notificationStore = getStoredNotifications();
    return [...notificationStore].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async get(id: string): Promise<Notification | undefined> {
    await new Promise((r) => setTimeout(r, 100));
    notificationStore = getStoredNotifications();
    return notificationStore.find((n) => n.id === id);
  },

  async getUnreadCount(): Promise<number> {
    await new Promise((r) => setTimeout(r, 100));
    notificationStore = getStoredNotifications();
    return notificationStore.filter((n) => !n.isRead).length;
  },

  async create(notification: Omit<Notification, "id" | "createdAt" | "isRead">): Promise<Notification> {
    await new Promise((r) => setTimeout(r, 200));
    notificationStore = getStoredNotifications();

    const newNotification: Notification = {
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

  async markAsRead(id: string): Promise<Notification | null> {
    await new Promise((r) => setTimeout(r, 200));
    notificationStore = getStoredNotifications();
    const idx = notificationStore.findIndex((n) => n.id === id);
    if (idx === -1) return null;
    notificationStore[idx] = {
      ...notificationStore[idx],
      isRead: true,
      readAt: new Date().toISOString(),
    };
    saveNotifications(notificationStore);
    return notificationStore[idx];
  },

  async markAllAsRead(): Promise<number> {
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

  async clear(id: string): Promise<boolean> {
    await new Promise((r) => setTimeout(r, 200));
    notificationStore = getStoredNotifications();
    const idx = notificationStore.findIndex((n) => n.id === id);
    if (idx === -1) return false;
    notificationStore.splice(idx, 1);
    saveNotifications(notificationStore);
    return true;
  },

  async clearAll(): Promise<void> {
    await new Promise((r) => setTimeout(r, 200));
    notificationStore = [];
    saveNotifications(notificationStore);
  },

  async getPreferences(): Promise<NotificationPreferences> {
    await new Promise((r) => setTimeout(r, 100));
    return getStoredPreferences();
  },

  async updatePreferences(preferences: Partial<NotificationPreferences>): Promise<NotificationPreferences> {
    await new Promise((r) => setTimeout(r, 200));
    const updated = { ...getStoredPreferences(), ...preferences };
    savePreferences(updated);
    return updated;
  },

  /** Generate notifications from the live shared records, skipping duplicates. */
  async generateSmartNotifications(): Promise<Notification[]> {
    notificationStore = getStoredNotifications();
    const prefs = getStoredPreferences();
    const now = new Date();
    const today = toDateKey(now);
    const tomorrowDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    const tomorrow = toDateKey(tomorrowDate);

    const orders = liveOrders();
    const customers = liveCustomers();
    const payments = livePayments();

    const newNotifications: Notification[] = [];

    const exists = (type: NotificationType, relatedId: string) =>
      notificationStore.some(
        (n) =>
          n.type === type &&
          (n.relatedOrderId === relatedId ||
            n.relatedCustomerId === relatedId ||
            n.relatedPaymentId === relatedId)
      );

    const activeOrders = orders.filter((order) => order.status !== "delivered" && order.status !== "cancelled");
    const customerName = (customerId: string) =>
      customers.find((customer) => customer.id === customerId)?.fullName || "Unknown Customer";

    // 1. Delivery due today / tomorrow / overdue
    if (prefs.deliveryReminders) {
      for (const order of activeOrders) {
        const expectedKey = toDateKey(order.expectedDelivery);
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
        } else if (expectedKey === tomorrow && !exists("delivery_due_tomorrow", order.id)) {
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
        if (!Number.isNaN(expected.getTime()) && toDateKey(expected) < today && !exists("delivery_overdue", order.id)) {
          const daysOverdue = Math.max(
            1,
            Math.ceil((now.getTime() - expected.getTime()) / (1000 * 60 * 60 * 24))
          );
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
        if (toDateKey(customer.createdAt) === today && !exists("new_customer", customer.id)) {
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
        if (toDateKey(order.createdAt) === today && !exists("new_order", order.id)) {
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
        if (toDateKey(payment.paidAt) === today && !payment.isRefunded && !exists("payment_received", payment.id)) {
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
          const age = Math.ceil(
            (now.getTime() - new Date(order.createdAt).getTime()) / (1000 * 60 * 60 * 24)
          );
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
  async initialize(): Promise<Notification[]> {
    const lastCheck = getLastCheckTime();
    const now = new Date();
    const shouldGenerate = !lastCheck || now.getTime() - new Date(lastCheck).getTime() > 3600000;

    if (shouldGenerate) {
      return this.generateSmartNotifications();
    }

    return this.list();
  },
};
