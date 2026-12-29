"use strict";
/**
 * Report Service - Loads shared application records and builds analytics.
 *
 * All reports are generated from the existing order, payment, customer and
 * delivery services. Nothing is duplicated or re-created here.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.reportService = exports.deliveryService = exports.getDateRange = exports.formatShortDate = exports.formatRangeLabel = exports.formatInr = exports.formatBucketLabel = exports.dateKey = exports.DATE_RANGE_PRESETS = void 0;
const order_service_1 = require("@/services/order.service");
const payment_service_1 = require("@/services/payment.service");
const customer_service_1 = require("@/services/customer.service");
const delivery_service_1 = require("@/services/delivery.service");
const report_analytics_1 = require("@/lib/report-analytics");
var report_analytics_2 = require("@/lib/report-analytics");
Object.defineProperty(exports, "DATE_RANGE_PRESETS", { enumerable: true, get: function () { return report_analytics_2.DATE_RANGE_PRESETS; } });
Object.defineProperty(exports, "dateKey", { enumerable: true, get: function () { return report_analytics_2.dateKey; } });
Object.defineProperty(exports, "formatBucketLabel", { enumerable: true, get: function () { return report_analytics_2.formatBucketLabel; } });
Object.defineProperty(exports, "formatInr", { enumerable: true, get: function () { return report_analytics_2.formatInr; } });
Object.defineProperty(exports, "formatRangeLabel", { enumerable: true, get: function () { return report_analytics_2.formatRangeLabel; } });
Object.defineProperty(exports, "formatShortDate", { enumerable: true, get: function () { return report_analytics_2.formatShortDate; } });
Object.defineProperty(exports, "getDateRange", { enumerable: true, get: function () { return report_analytics_2.getDateRange; } });
var delivery_service_2 = require("@/services/delivery.service");
Object.defineProperty(exports, "deliveryService", { enumerable: true, get: function () { return delivery_service_2.deliveryService; } });
const delay = (ms = 250) => new Promise((resolve) => setTimeout(resolve, ms));
function uniqueById(items) {
    const seen = new Set();
    return items.filter((item) => {
        if (!item?.id || seen.has(item.id))
            return false;
        seen.add(item.id);
        return true;
    });
}
async function loadRecords() {
    const [orders, payments, customers] = await Promise.all([
        order_service_1.orderService.list(),
        payment_service_1.paymentService.list(),
        customer_service_1.customerService.list(),
    ]);
    return {
        orders: uniqueById(orders),
        payments: uniqueById(payments),
        customers: uniqueById(customers),
    };
}
function paymentTotals(records) {
    const orderById = new Map(records.orders.map((order) => [order.id, order]));
    const paidByOrder = new Map();
    for (const payment of records.payments) {
        if (payment.isRefunded)
            continue;
        if (!orderById.has(payment.orderId))
            continue;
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
        if (order.status === "cancelled" || order.totalAmount <= 0)
            continue;
        const paid = paidByOrder.get(order.id) ?? 0;
        if (paid >= order.totalAmount - 0.01)
            fullyPaidOrders += 1;
        else if (paid > 0.01)
            partiallyPaidOrders += 1;
        else
            unpaidOrders += 1;
    }
    const todayKey = (0, report_analytics_1.dateKey)(new Date());
    const monthKey = todayKey.slice(0, 7);
    const receivedToday = records.payments
        .filter((payment) => !payment.isRefunded && (0, report_analytics_1.dateKey)(payment.paidAt) === todayKey)
        .reduce((sum, payment) => sum + payment.amount, 0);
    const receivedThisMonth = records.payments
        .filter((payment) => !payment.isRefunded && (0, report_analytics_1.dateKey)(payment.paidAt).slice(0, 7) === monthKey)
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
exports.reportService = {
    /** Full analytics payload for the selected date range. */
    async getReport(range) {
        await delay(300);
        const [records, deliveries] = await Promise.all([loadRecords(), delivery_service_1.deliveryService.list()]);
        return (0, report_analytics_1.buildReport)({
            orders: records.orders,
            payments: records.payments,
            customers: records.customers,
            deliveries,
        }, range);
    },
    /** All-time headline statistics used by the dashboard. */
    async getStats() {
        await delay(250);
        const records = await loadRecords();
        const totals = paymentTotals(records);
        const todayKey = (0, report_analytics_1.dateKey)(new Date());
        const monthKey = todayKey.slice(0, 7);
        const totalCustomers = records.customers.length;
        const totalOrders = records.orders.length;
        const activeOrders = records.orders.filter((order) => order.status !== "delivered" && order.status !== "cancelled").length;
        const completedOrders = records.orders.filter((order) => order.status === "delivered").length;
        const cancelledOrders = records.orders.filter((order) => order.status === "cancelled").length;
        const pendingDeliveries = records.orders.filter((order) => order.status !== "delivered" &&
            order.status !== "cancelled" &&
            (0, report_analytics_1.dateKey)(order.expectedDelivery) >= todayKey).length;
        const newCustomers = records.customers.filter((customer) => (0, report_analytics_1.dateKey)(customer.createdAt).slice(0, 7) === monthKey).length;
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
        const orders = await order_service_1.orderService.list();
        const statuses = ["draft", "confirmed", "in_progress", "ready", "delivered", "cancelled"];
        return statuses.map((status) => ({
            status,
            count: orders.filter((order) => order.status === status).length,
        }));
    },
    async getRecentOrders() {
        await delay(200);
        const orders = await order_service_1.orderService.list();
        return [...orders]
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
            .slice(0, 6);
    },
    async getUpcomingDeliveries() {
        await delay(200);
        const orders = await order_service_1.orderService.list();
        const todayKey = (0, report_analytics_1.dateKey)(new Date());
        return [...orders]
            .filter((order) => order.status !== "delivered" &&
            order.status !== "cancelled" &&
            (0, report_analytics_1.dateKey)(order.expectedDelivery) >= todayKey)
            .sort((a, b) => new Date(a.expectedDelivery).getTime() - new Date(b.expectedDelivery).getTime())
            .slice(0, 5);
    },
    async getRecentCustomers() {
        await delay(200);
        const customers = await customer_service_1.customerService.list();
        return customers.slice(0, 5);
    },
    async getMonthlyOrders() {
        await delay(200);
        const orders = await order_service_1.orderService.list();
        return buildRecentMonths(6).map(({ key, label }) => ({
            month: label,
            count: orders.filter((order) => (0, report_analytics_1.dateKey)(order.createdAt).slice(0, 7) === key).length,
        }));
    },
    async getRevenueByMonth() {
        await delay(200);
        const orders = await order_service_1.orderService.list();
        return buildRecentMonths(6).map(({ key, label }) => {
            const revenue = orders
                .filter((order) => order.status !== "cancelled" &&
                (0, report_analytics_1.dateKey)(order.createdAt).slice(0, 7) === key)
                .reduce((sum, order) => sum + order.totalAmount, 0);
            return { month: label, revenue };
        });
    },
    async getTopCustomers() {
        await delay(200);
        const [orders, customers] = await Promise.all([
            order_service_1.orderService.list(),
            customer_service_1.customerService.list(),
        ]);
        const customerOrderCounts = {};
        for (const order of orders) {
            if (order.status === "cancelled")
                continue;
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
function buildRecentMonths(count) {
    const now = new Date();
    const months = [];
    for (let offset = count - 1; offset >= 0; offset -= 1) {
        const date = new Date(now.getFullYear(), now.getMonth() - offset, 1);
        months.push({
            key: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`,
            label: date.toLocaleDateString("en-IN", { month: "short" }),
        });
    }
    return months;
}
