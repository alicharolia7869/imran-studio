"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.deliveryService = void 0;
const api_client_1 = require("@/lib/api-client");
function mapApiDelivery(apiDelivery) {
    return {
        id: apiDelivery.id,
        orderId: apiDelivery.order_id,
        orderNumber: apiDelivery.order_number,
        customerName: apiDelivery.customer_name,
        customerPhone: apiDelivery.customer_phone,
        deliveryAddress: apiDelivery.delivery_address,
        expectedDelivery: apiDelivery.expected_delivery,
        actualDelivery: apiDelivery.actual_delivery,
        status: apiDelivery.status,
        notes: apiDelivery.notes,
        createdAt: apiDelivery.created_at,
        updatedAt: apiDelivery.updated_at,
    };
}
function withComputedStatus(delivery) {
    if (delivery.status === "delivered" || delivery.actualDelivery) {
        return { ...delivery, status: "delivered" };
    }
    const today = new Date().toISOString().slice(0, 10);
    const expected = delivery.expectedDelivery.slice(0, 10);
    return { ...delivery, status: expected < today ? "overdue" : delivery.status };
}
exports.deliveryService = {
    async list() {
        const result = await api_client_1.deliveriesApi.list();
        const list = (result.deliveries?.map(mapApiDelivery) || []).map(withComputedStatus);
        return list.sort((a, b) => a.expectedDelivery.localeCompare(b.expectedDelivery));
    },
    async get(id) {
        try {
            const delivery = await api_client_1.deliveriesApi.get(id);
            return withComputedStatus(mapApiDelivery(delivery));
        }
        catch {
            return undefined;
        }
    },
    async getByOrder(orderId) {
        const result = await api_client_1.deliveriesApi.list({ orderId });
        const delivery = result.deliveries?.[0];
        return delivery ? withComputedStatus(mapApiDelivery(delivery)) : undefined;
    },
    async schedule(input) {
        if (!input.orderId)
            throw new Error("Please select an order to schedule");
        if (!input.expectedDelivery || Number.isNaN(new Date(input.expectedDelivery).getTime())) {
            throw new Error("A valid delivery date is required");
        }
        const order = await api_client_1.ordersApi.get(input.orderId);
        if (!order)
            throw new Error("Order not found. It may have been removed.");
        if (order.status === "cancelled")
            throw new Error("Cancelled orders cannot be scheduled for delivery");
        if (order.status === "delivered")
            throw new Error("This order is already delivered");
        const existing = await this.getByOrder(input.orderId);
        if (existing) {
            const delivery = await api_client_1.deliveriesApi.update(existing.id, {
                expected_delivery: input.expectedDelivery,
                notes: input.notes?.trim() || existing.notes,
                status: "pending",
            });
            return withComputedStatus(mapApiDelivery(delivery));
        }
        const customer = await api_client_1.customersApi.get(order.customer_id);
        const delivery = await api_client_1.deliveriesApi.create({
            order_id: order.id,
            order_number: order.order_number,
            customer_name: customer?.full_name || "Unknown Customer",
            customer_phone: customer?.phone || "",
            delivery_address: [customer?.address, customer?.city].filter(Boolean).join(", "),
            expected_delivery: input.expectedDelivery,
            status: "pending",
            notes: input.notes?.trim() || "Scheduled from order delivery date",
        });
        return withComputedStatus(mapApiDelivery(delivery));
    },
    async create(input) {
        return this.schedule({
            orderId: input.orderId,
            expectedDelivery: input.expectedDelivery,
            notes: input.notes,
        });
    },
    async reschedule(id, expectedDelivery) {
        if (!expectedDelivery || Number.isNaN(new Date(expectedDelivery).getTime())) {
            throw new Error("A valid delivery date is required");
        }
        const delivery = await api_client_1.deliveriesApi.update(id, {
            expected_delivery: expectedDelivery,
            status: "pending",
        });
        if (!delivery)
            return null;
        if (delivery.status === "delivered") {
            throw new Error("Delivered records cannot be rescheduled");
        }
        return withComputedStatus(mapApiDelivery(delivery));
    },
    async markDelivered(id, deliveredAt) {
        const actual = deliveredAt || new Date().toISOString();
        const delivery = await api_client_1.deliveriesApi.markDelivered(id, actual);
        if (!delivery)
            return null;
        return withComputedStatus(mapApiDelivery(delivery));
    },
    async markOrderDelivered(orderId, deliveredAt) {
        const actual = deliveredAt || new Date().toISOString();
        const existing = await this.getByOrder(orderId);
        if (existing) {
            await api_client_1.deliveriesApi.update(existing.id, {
                status: "delivered",
                actual_delivery: actual,
            });
        }
        await api_client_1.ordersApi.updateStatus(orderId, "delivered");
    },
};
