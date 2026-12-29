"use strict";
/**
 * Global Search Service - Unified search across all shared records.
 * Reads the same localStorage-backed dataset as every module.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.searchService = void 0;
const mockData_1 = require("@/data/mockData");
const data_store_1 = require("@/lib/data-store");
function generateId() {
    return `search_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}
function matchesQuery(text, query) {
    if (!text)
        return false;
    return text.toLowerCase().includes(query.toLowerCase());
}
function formatAmount(amount) {
    return `₹${amount.toLocaleString("en-IN")}`;
}
function formatDay(value) {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? "-" : date.toLocaleDateString("en-IN");
}
exports.searchService = {
    async search(query) {
        if (!query.trim())
            return [];
        const lowerQuery = query.toLowerCase();
        const results = [];
        const customers = (0, data_store_1.uniqueById)((0, data_store_1.readList)(data_store_1.STORAGE_KEYS.customers, mockData_1.customers));
        const orders = (0, data_store_1.uniqueById)((0, data_store_1.readList)(data_store_1.STORAGE_KEYS.orders, mockData_1.orders));
        const payments = (0, data_store_1.uniqueById)((0, data_store_1.readList)(data_store_1.STORAGE_KEYS.payments, mockData_1.payments));
        const measurements = (0, data_store_1.uniqueById)((0, data_store_1.readList)(data_store_1.STORAGE_KEYS.measurements, mockData_1.measurements));
        const customerName = (customerId) => customers.find((customer) => customer.id === customerId)?.fullName || "Unknown Customer";
        // Customers
        const customerResults = customers
            .filter((customer) => customer.isActive !== false)
            .filter((customer) => matchesQuery(customer.fullName, lowerQuery) ||
            matchesQuery(customer.phone, lowerQuery) ||
            matchesQuery(customer.id, lowerQuery) ||
            matchesQuery(customer.email, lowerQuery) ||
            matchesQuery(customer.city, lowerQuery))
            .slice(0, 10)
            .map((customer) => ({
            id: generateId(),
            type: "customer",
            title: customer.fullName,
            subtitle: `${customer.phone} · ${customer.city || "No city"}`,
            description: customer.email,
            route: `/customers/${customer.id}`,
            data: customer,
        }));
        if (customerResults.length > 0) {
            results.push({ category: "Customers", results: customerResults });
        }
        // Orders
        const orderResults = orders
            .filter((order) => matchesQuery(order.orderNumber, lowerQuery) ||
            matchesQuery(order.garmentType, lowerQuery) ||
            matchesQuery(order.id, lowerQuery) ||
            matchesQuery(order.status, lowerQuery) ||
            matchesQuery(order.notes, lowerQuery) ||
            matchesQuery(customerName(order.customerId), lowerQuery))
            .slice(0, 10)
            .map((order) => ({
            id: generateId(),
            type: "order",
            title: `${order.orderNumber} · ${order.garmentType}`,
            subtitle: `${customerName(order.customerId)} · ${order.status.replace("_", " ")}`,
            description: `${formatAmount(order.totalAmount)} · Expected ${formatDay(order.expectedDelivery)}`,
            route: `/orders/${order.id}`,
            data: order,
        }));
        if (orderResults.length > 0) {
            results.push({ category: "Orders", results: orderResults });
        }
        // Payments (refunded records remain searchable for history)
        const paymentResults = payments
            .filter((payment) => matchesQuery(payment.receiptNumber, lowerQuery) ||
            matchesQuery(payment.orderNumber, lowerQuery) ||
            matchesQuery(payment.customerName, lowerQuery) ||
            matchesQuery(payment.method, lowerQuery) ||
            matchesQuery(payment.paymentType, lowerQuery) ||
            matchesQuery(payment.transactionReference, lowerQuery) ||
            matchesQuery(payment.customerPhone, lowerQuery))
            .slice(0, 10)
            .map((payment) => ({
            id: generateId(),
            type: "payment",
            title: `${payment.receiptNumber} · ${payment.method.toUpperCase()} · ${payment.paymentType}`,
            subtitle: `${payment.customerName} · Order ${payment.orderNumber}`,
            description: `${formatAmount(payment.amount)} · ${formatDay(payment.paidAt)}${payment.isRefunded ? " · refunded" : ""}`,
            route: `/payments?receipt=${encodeURIComponent(payment.receiptNumber)}`,
            data: payment,
        }));
        if (paymentResults.length > 0) {
            results.push({ category: "Payments", results: paymentResults });
        }
        // Deliveries
        const deliveryResults = orders
            .filter((order) => order.status !== "cancelled")
            .filter((order) => matchesQuery(order.orderNumber, lowerQuery) ||
            matchesQuery(order.garmentType, lowerQuery) ||
            matchesQuery(order.status, lowerQuery) ||
            matchesQuery(customerName(order.customerId), lowerQuery))
            .slice(0, 10)
            .map((order) => {
            const delivered = order.status === "delivered";
            const overdue = !delivered && new Date(order.expectedDelivery) < new Date();
            const deliveryStatus = delivered ? "delivered" : overdue ? "overdue" : order.status;
            return {
                id: generateId(),
                type: "delivery",
                title: `${order.orderNumber} · ${order.garmentType}`,
                subtitle: `${customerName(order.customerId)} · ${deliveryStatus.replace("_", " ")}`,
                description: `Expected ${formatDay(order.expectedDelivery)}${order.actualDelivery ? ` · Delivered ${formatDay(order.actualDelivery)}` : ""}`,
                route: `/tracking/${order.id}`,
                data: order,
            };
        });
        if (deliveryResults.length > 0) {
            results.push({ category: "Deliveries", results: deliveryResults });
        }
        // Measurements
        const measurementResults = measurements
            .filter((measurement) => matchesQuery(measurement.garmentType, lowerQuery) ||
            matchesQuery(measurement.customerName, lowerQuery) ||
            matchesQuery(customerName(measurement.customerId), lowerQuery) ||
            matchesQuery(measurement.id, lowerQuery) ||
            matchesQuery(measurement.notes, lowerQuery) ||
            matchesQuery(measurement.tailorNotes, lowerQuery))
            .slice(0, 10)
            .map((measurement) => ({
            id: generateId(),
            type: "measurement",
            title: `${measurement.garmentType} Measurements`,
            subtitle: `${customerName(measurement.customerId)} · ${measurement.unit}`,
            description: `Chest ${measurement.chest ?? "-"}, Waist ${measurement.waist ?? "-"} ${measurement.unit}`,
            route: `/measurements/${measurement.id}`,
            data: measurement,
        }));
        if (measurementResults.length > 0) {
            results.push({ category: "Measurements", results: measurementResults });
        }
        return results;
    },
    async getSuggestions(query, limit = 5) {
        if (!query.trim() || query.length < 2)
            return [];
        const results = await this.search(query);
        const suggestions = [];
        for (const category of results) {
            for (const result of category.results) {
                if (suggestions.length >= limit)
                    return suggestions;
                suggestions.push(result.title);
            }
        }
        return suggestions;
    },
};
