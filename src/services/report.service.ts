/**
 * Report Service - Loads shared application records and builds analytics.
 *
 * All reports are generated from the existing order, payment, customer and
 * delivery services. Nothing is duplicated or re-created here.
 */

import { orderService } from "@/services/order.service";
import { paymentService } from "@/services/payment.service";
import { customerService } from "@/services/customer.service";
import { deliveryService } from "@/services/delivery.service";
import { buildReport, dateKey } from "@/lib/report-analytics";
import type { DateRange, ReportPayload } from "@/lib/report-analytics";
import type { Order } from "@/types/order";
import type { Payment } from "@/types/payment";
import type { Customer } from "@/types/customer";

export type {
  BusinessSummary,
  CustomerHistoryRow,
  CustomerReport,
  DateRange,
  DateRangePreset,
  DeliveryPerformancePoint,
  DeliveryReport,
  DeliveryRow,
  GarmentCount,
  OrderReport,
  OrderRow,
  OrderStatusCount,
  OverviewReport,
  PaymentHistoryRow,
  PaymentMethodTotal,
  PaymentReport,
  ReportDeliveryStatus,
  ReportPayload,
  ReportPaymentStatus,
  SalesBucket,
  SalesGranularity,
  SalesReport,
} from "@/lib/report-analytics";

export {
  DATE_RANGE_PRESETS,
  dateKey,
  formatBucketLabel,
  formatInr,
  formatRangeLabel,
  formatShortDate,
  getDateRange,
} from "@/lib/report-analytics";

export { deliveryService } from "@/services/delivery.service";

const delay = (ms = 250) => new Promise((resolve) => setTimeout(resolve, ms));

function uniqueById<T extends { id: string }>(items: T[]): T[] {
  const seen = new Set<string>();
  return items.filter((item) => {
    if (!item?.id || seen.has(item.id)) return false;
    seen.add(item.id);
    return true;
  });
}

interface Records {
  orders: Order[];
  payments: Payment[];
  customers: Customer[];
}

async function loadRecords(): Promise<Records> {
  const [orders, payments, customers] = await Promise.all([
    orderService.list(),
    paymentService.list(),
    customerService.list(),
  ]);
  return {
    orders: uniqueById(orders),
    payments: uniqueById(payments),
    customers: uniqueById(customers),
  };
}

function paymentTotals(records: Records) {
  const orderById = new Map(records.orders.map((order) => [order.id, order]));
  const paidByOrder = new Map<string, number>();

  for (const payment of records.payments) {
    if (payment.isRefunded) continue;
    if (!orderById.has(payment.orderId)) continue;
    paidByOrder.set(payment.orderId, (paidByOrder.get(payment.orderId) ?? 0) + payment.amount);
  }

  const totalOrderValue = records.orders
    .filter((order) => order.status !== "cancelled")
    .reduce((sum, order) => sum + order.totalAmount, 0);

  const totalReceived = records.payments
    .filter((payment) => !payment.isRefunded)
    .reduce((sum, payment) => sum + payment.amount, 0);

  const totalPending = records.orders
    .filter((order) => order.status !== "cancelled")
    .reduce((sum, order) => {
      const paid = paidByOrder.get(order.id) ?? 0;
      return sum + Math.max(0, order.totalAmount - paid);
    }, 0);

  let fullyPaidOrders = 0;
  let partiallyPaidOrders = 0;
  let unpaidOrders = 0;

  for (const order of records.orders) {
    if (order.status === "cancelled" || order.totalAmount <= 0) continue;
    const paid = paidByOrder.get(order.id) ?? 0;
    if (paid >= order.totalAmount - 0.01) fullyPaidOrders += 1;
    else if (paid > 0.01) partiallyPaidOrders += 1;
    else unpaidOrders += 1;
  }

  const todayKey = dateKey(new Date());
  const monthKey = todayKey.slice(0, 7);

  const receivedToday = records.payments
    .filter((payment) => !payment.isRefunded && dateKey(payment.paidAt) === todayKey)
    .reduce((sum, payment) => sum + payment.amount, 0);

  const receivedThisMonth = records.payments
    .filter((payment) => !payment.isRefunded && dateKey(payment.paidAt).slice(0, 7) === monthKey)
    .reduce((sum, payment) => sum + payment.amount, 0);

  return {
    totalOrderValue,
    totalReceived,
    totalPending,
    fullyPaidOrders,
    partiallyPaidOrders,
    unpaidOrders,
    receivedToday,
    receivedThisMonth,
  };
}

export const reportService = {
  /** Full analytics payload for the selected date range. */
  async getReport(range: DateRange): Promise<ReportPayload> {
    await delay(300);
    const [records, deliveries] = await Promise.all([loadRecords(), deliveryService.list()]);
    return buildReport(
      {
        orders: records.orders,
        payments: records.payments,
        customers: records.customers,
        deliveries,
      },
      range
    );
  },

  /** All-time headline statistics used by the dashboard. */
  async getStats() {
    await delay(250);
    const records = await loadRecords();
    const totals = paymentTotals(records);
    const todayKey = dateKey(new Date());
    const monthKey = todayKey.slice(0, 7);

    const totalCustomers = records.customers.length;
    const totalOrders = records.orders.length;
    const activeOrders = records.orders.filter(
      (order) => order.status !== "delivered" && order.status !== "cancelled"
    ).length;
    const completedOrders = records.orders.filter((order) => order.status === "delivered").length;
    const cancelledOrders = records.orders.filter((order) => order.status === "cancelled").length;
    const pendingDeliveries = records.orders.filter(
      (order) =>
        order.status !== "delivered" &&
        order.status !== "cancelled" &&
        dateKey(order.expectedDelivery) >= todayKey
    ).length;

    const newCustomers = records.customers.filter(
      (customer) => dateKey(customer.createdAt).slice(0, 7) === monthKey
    ).length;

    return {
      totalCustomers,
      totalOrders,
      activeOrders,
      completedOrders,
      cancelledOrders,
      pendingDeliveries,
      pendingPayments: totals.totalPending,
      totalOrderValue: totals.totalOrderValue,
      totalRevenue: totals.totalOrderValue,
      totalReceived: totals.totalReceived,
      totalPending: totals.totalPending,
      receivedToday: totals.receivedToday,
      receivedThisMonth: totals.receivedThisMonth,
      fullyPaidOrders: totals.fullyPaidOrders,
      partiallyPaidOrders: totals.partiallyPaidOrders,
      unpaidOrders: totals.unpaidOrders,
      newCustomers,
    };
  },

  async getOrdersByStatus() {
    await delay(200);
    const orders = await orderService.list();
    const statuses = ["draft", "confirmed", "in_progress", "ready", "delivered", "cancelled"];
    return statuses.map((status) => ({
      status,
      count: orders.filter((order) => order.status === status).length,
    }));
  },

  async getRecentOrders(): Promise<Order[]> {
    await delay(200);
    const orders = await orderService.list();
    return [...orders]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 6);
  },

  async getUpcomingDeliveries(): Promise<Order[]> {
    await delay(200);
    const orders = await orderService.list();
    const todayKey = dateKey(new Date());
    return [...orders]
      .filter(
        (order) =>
          order.status !== "delivered" &&
          order.status !== "cancelled" &&
          dateKey(order.expectedDelivery) >= todayKey
      )
      .sort(
        (a, b) =>
          new Date(a.expectedDelivery).getTime() - new Date(b.expectedDelivery).getTime()
      )
      .slice(0, 5);
  },

  async getRecentCustomers() {
    await delay(200);
    const customers = await customerService.list();
    return customers.slice(0, 5);
  },

  async getMonthlyOrders() {
    await delay(200);
    const orders = await orderService.list();
    return buildRecentMonths(6).map(({ key, label }) => ({
      month: label,
      count: orders.filter((order) => dateKey(order.createdAt).slice(0, 7) === key).length,
    }));
  },

  async getRevenueByMonth() {
    await delay(200);
    const orders = await orderService.list();
    return buildRecentMonths(6).map(({ key, label }) => {
      const revenue = orders
        .filter(
          (order) =>
            order.status !== "cancelled" &&
            dateKey(order.createdAt).slice(0, 7) === key
        )
        .reduce((sum, order) => sum + order.totalAmount, 0);
      return { month: label, revenue };
    });
  },

  async getTopCustomers() {
    await delay(200);
    const [orders, customers] = await Promise.all([
      orderService.list(),
      customerService.list(),
    ]);

    const customerOrderCounts: Record<string, { orders: number; spent: number }> = {};
    for (const order of orders) {
      if (order.status === "cancelled") continue;
      if (!customerOrderCounts[order.customerId]) {
        customerOrderCounts[order.customerId] = { orders: 0, spent: 0 };
      }
      customerOrderCounts[order.customerId].orders += 1;
      customerOrderCounts[order.customerId].spent += order.totalAmount;
    }

    return customers
      .map((customer) => ({
        name: customer.fullName,
        orders: customerOrderCounts[customer.id]?.orders || 0,
        spent: customerOrderCounts[customer.id]?.spent || 0,
      }))
      .filter((customer) => customer.orders > 0)
      .sort((a, b) => b.spent - a.spent)
      .slice(0, 5);
  },
};

function buildRecentMonths(count: number): Array<{ key: string; label: string }> {
  const now = new Date();
  const months: Array<{ key: string; label: string }> = [];
  for (let offset = count - 1; offset >= 0; offset -= 1) {
    const date = new Date(now.getFullYear(), now.getMonth() - offset, 1);
    months.push({
      key: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`,
      label: date.toLocaleDateString("en-IN", { month: "short" }),
    });
  }
  return months;
}
