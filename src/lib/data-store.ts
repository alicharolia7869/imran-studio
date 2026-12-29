/**
 * Shared data-store helpers.
 *
 * Every module (customers, measurements, orders, payments, deliveries,
 * notifications, reports) reads and writes the same localStorage records
 * through these helpers, so derived values such as payment status are always
 * calculated from the shared records instead of being stored twice.
 */

import type { Order } from "@/types/order";
import type { Payment, PaymentStatus } from "@/types/payment";

export const STORAGE_KEYS = {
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
} as const;

export const ALL_DEMO_STORAGE_KEYS: string[] = Object.values(STORAGE_KEYS);

export function isBrowser(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

export function readList<T>(key: string, seed: T[]): T[] {
  if (!isBrowser()) return [...seed];
  const stored = window.localStorage.getItem(key);
  if (!stored) return [...seed];
  try {
    const parsed = JSON.parse(stored);
    return Array.isArray(parsed) ? parsed : [...seed];
  } catch {
    return [...seed];
  }
}

export function writeList<T>(key: string, items: T[]): void {
  if (!isBrowser()) return;
  window.localStorage.setItem(key, JSON.stringify(items));
}

export function uniqueById<T extends { id?: string }>(items: T[]): T[] {
  const seen = new Set<string>();
  return items.filter((item) => {
    if (!item || !item.id || seen.has(item.id)) return false;
    seen.add(item.id);
    return true;
  });
}

/** Local calendar key (YYYY-MM-DD) without UTC shifting. */
export function toDateKey(value: string | Date): string {
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "";
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export interface DerivedPaymentState {
  totalPaid: number;
  outstanding: number;
  paymentStatus: PaymentStatus;
}

/** Payment totals for a single order, ignoring refunded payments. */
export function deriveOrderPayments(order: Order, payments: Payment[]): DerivedPaymentState {
  const totalPaid = payments
    .filter((payment) => payment.orderId === order.id && !payment.isRefunded)
    .reduce((sum, payment) => sum + payment.amount, 0);

  // A cancelled order can never carry a collectable balance. Any advance that
  // was taken is expected to be refunded and stays visible in payment history.
  if (order.status === "cancelled") {
    return { totalPaid, outstanding: 0, paymentStatus: totalPaid > 0 ? "refunded" : "unpaid" };
  }

  const outstanding = Math.max(0, order.totalAmount - totalPaid);
  let paymentStatus: PaymentStatus = "unpaid";
  if (totalPaid >= order.totalAmount - 0.01 && order.totalAmount > 0) {
    paymentStatus = "paid";
  } else if (totalPaid > 0.01) {
    paymentStatus = "partial";
  }

  return { totalPaid, outstanding, paymentStatus };
}

/** Recalculate the stored payment fields for every order from payment records. */
export function withDerivedPayments(orders: Order[], payments: Payment[]): Order[] {
  return orders.map((order) => {
    const derived = deriveOrderPayments(order, payments);
    return { ...order, ...derived };
  });
}

export function recalculateOrderRecord(orderId: string, orders: Order[], payments: Payment[]): Order | null {
  const index = orders.findIndex((order) => order.id === orderId);
  if (index === -1) return null;
  const order = orders[index];
  const updated: Order = {
    ...order,
    ...deriveOrderPayments(order, payments),
    updatedAt: new Date().toISOString(),
  };
  orders[index] = updated;
  return updated;
}
