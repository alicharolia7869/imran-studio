/**
 * Global Search Service - Unified search across all shared records.
 * Reads the same localStorage-backed dataset as every module.
 */

import { customers as seedCustomers, orders as seedOrders, payments as seedPayments, measurements as seedMeasurements } from "@/data/mockData";
import { readList, uniqueById, STORAGE_KEYS } from "@/lib/data-store";
import type { SearchResult, SearchCategory, Customer } from "@/types";
import type { Order } from "@/types/order";
import type { Payment } from "@/types/payment";
import type { Measurement } from "@/types/measurement";

function generateId(): string {
  return `search_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

function matchesQuery(text: string | undefined, query: string): boolean {
  if (!text) return false;
  return text.toLowerCase().includes(query.toLowerCase());
}

function formatAmount(amount: number): string {
  return `₹${amount.toLocaleString("en-IN")}`;
}

function formatDay(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "-" : date.toLocaleDateString("en-IN");
}

export const searchService = {
  async search(query: string): Promise<SearchCategory[]> {
    if (!query.trim()) return [];

    const lowerQuery = query.toLowerCase();
    const results: SearchCategory[] = [];

    const customers = uniqueById(readList<Customer>(STORAGE_KEYS.customers, seedCustomers));
    const orders = uniqueById(readList<Order>(STORAGE_KEYS.orders, seedOrders));
    const payments = uniqueById(readList<Payment>(STORAGE_KEYS.payments, seedPayments));
    const measurements = uniqueById(readList<Measurement>(STORAGE_KEYS.measurements, seedMeasurements));

    const customerName = (customerId: string) =>
      customers.find((customer) => customer.id === customerId)?.fullName || "Unknown Customer";

    // Customers
    const customerResults: SearchResult[] = customers
      .filter((customer) => customer.isActive !== false)
      .filter(
        (customer) =>
          matchesQuery(customer.fullName, lowerQuery) ||
          matchesQuery(customer.phone, lowerQuery) ||
          matchesQuery(customer.id, lowerQuery) ||
          matchesQuery(customer.email, lowerQuery) ||
          matchesQuery(customer.city, lowerQuery)
      )
      .slice(0, 10)
      .map((customer) => ({
        id: generateId(),
        type: "customer" as const,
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
    const orderResults: SearchResult[] = orders
      .filter(
        (order) =>
          matchesQuery(order.orderNumber, lowerQuery) ||
          matchesQuery(order.garmentType, lowerQuery) ||
          matchesQuery(order.id, lowerQuery) ||
          matchesQuery(order.status, lowerQuery) ||
          matchesQuery(order.notes, lowerQuery) ||
          matchesQuery(customerName(order.customerId), lowerQuery)
      )
      .slice(0, 10)
      .map((order) => ({
        id: generateId(),
        type: "order" as const,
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
    const paymentResults: SearchResult[] = payments
      .filter(
        (payment) =>
          matchesQuery(payment.receiptNumber, lowerQuery) ||
          matchesQuery(payment.orderNumber, lowerQuery) ||
          matchesQuery(payment.customerName, lowerQuery) ||
          matchesQuery(payment.method, lowerQuery) ||
          matchesQuery(payment.paymentType, lowerQuery) ||
          matchesQuery(payment.transactionReference, lowerQuery) ||
          matchesQuery(payment.customerPhone, lowerQuery)
      )
      .slice(0, 10)
      .map((payment) => ({
        id: generateId(),
        type: "payment" as const,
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
    const deliveryResults: SearchResult[] = orders
      .filter((order) => order.status !== "cancelled")
      .filter(
        (order) =>
          matchesQuery(order.orderNumber, lowerQuery) ||
          matchesQuery(order.garmentType, lowerQuery) ||
          matchesQuery(order.status, lowerQuery) ||
          matchesQuery(customerName(order.customerId), lowerQuery)
      )
      .slice(0, 10)
      .map((order) => {
        const delivered = order.status === "delivered";
        const overdue = !delivered && new Date(order.expectedDelivery) < new Date();
        const deliveryStatus = delivered ? "delivered" : overdue ? "overdue" : order.status;
        return {
          id: generateId(),
          type: "delivery" as const,
          title: `${order.orderNumber} · ${order.garmentType}`,
          subtitle: `${customerName(order.customerId)} · ${deliveryStatus.replace("_", " ")}`,
          description: `Expected ${formatDay(order.expectedDelivery)}${
            order.actualDelivery ? ` · Delivered ${formatDay(order.actualDelivery)}` : ""
          }`,
          route: `/tracking/${order.id}`,
          data: order,
        };
      });

    if (deliveryResults.length > 0) {
      results.push({ category: "Deliveries", results: deliveryResults });
    }

    // Measurements
    const measurementResults: SearchResult[] = measurements
      .filter(
        (measurement) =>
          matchesQuery(measurement.garmentType, lowerQuery) ||
          matchesQuery(measurement.customerName, lowerQuery) ||
          matchesQuery(customerName(measurement.customerId), lowerQuery) ||
          matchesQuery(measurement.id, lowerQuery) ||
          matchesQuery(measurement.notes, lowerQuery) ||
          matchesQuery(measurement.tailorNotes, lowerQuery)
      )
      .slice(0, 10)
      .map((measurement) => ({
        id: generateId(),
        type: "measurement" as const,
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

  async getSuggestions(query: string, limit = 5): Promise<string[]> {
    if (!query.trim() || query.length < 2) return [];

    const results = await this.search(query);
    const suggestions: string[] = [];

    for (const category of results) {
      for (const result of category.results) {
        if (suggestions.length >= limit) return suggestions;
        suggestions.push(result.title);
      }
    }

    return suggestions;
  },
};
