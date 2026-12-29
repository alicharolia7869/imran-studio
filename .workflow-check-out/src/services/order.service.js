"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.orderService = void 0;
const api_client_1 = require("@/lib/api-client");
function mapApiOrder(apiOrder) {
    return {
        id: apiOrder.id,
        orderNumber: apiOrder.order_number,
        customerId: apiOrder.customer_id,
        garmentType: apiOrder.garment_type,
        measurementId: apiOrder.measurement_id,
        status: apiOrder.status,
        expectedDelivery: apiOrder.expected_delivery,
        actualDelivery: apiOrder.actual_delivery,
        totalAmount: apiOrder.total_amount,
        depositAmount: apiOrder.deposit_amount,
        totalPaid: apiOrder.total_paid,
        outstanding: apiOrder.outstanding,
        paymentStatus: apiOrder.payment_status,
        notes: apiOrder.notes,
        createdAt: apiOrder.created_at,
        updatedAt: apiOrder.updated_at,
    };
}
exports.orderService = {
    async list() {
        const result = await api_client_1.ordersApi.list();
        return result.orders?.map(mapApiOrder) || [];
    },
    async get(id) {
        if (!id)
            return undefined;
        try {
            const order = await api_client_1.ordersApi.get(id);
            return mapApiOrder(order);
        }
        catch {
            return undefined;
        }
    },
    async listByCustomer(customerId) {
        const result = await api_client_1.ordersApi.list({ customerId });
        return result.orders?.map(mapApiOrder) || [];
    },
    async listByStatus(status) {
        const result = await api_client_1.ordersApi.list({ status });
        return result.orders?.map(mapApiOrder) || [];
    },
    async create(input) {
        const order = await api_client_1.ordersApi.create({
            customer_id: input.customerId,
            garment_type: input.garmentType,
            measurement_id: input.measurementId,
            status: input.status,
            expected_delivery: input.expectedDelivery,
            total_amount: input.totalAmount,
            deposit_amount: input.depositAmount,
            notes: input.notes,
        });
        return mapApiOrder(order);
    },
    async updateStatus(id, status, deliveredAt) {
        try {
            const order = await api_client_1.ordersApi.updateStatus(id, status, undefined, undefined);
            return mapApiOrder(order);
        }
        catch {
            return null;
        }
    },
    async update(id, input) {
        try {
            const updateData = {};
            if (input.garmentType)
                updateData.garment_type = input.garmentType;
            if (input.measurementId !== undefined)
                updateData.measurement_id = input.measurementId;
            if (input.expectedDelivery)
                updateData.expected_delivery = input.expectedDelivery;
            if (input.totalAmount !== undefined)
                updateData.total_amount = input.totalAmount;
            if (input.notes !== undefined)
                updateData.notes = input.notes;
            const order = await api_client_1.ordersApi.update(id, updateData);
            return mapApiOrder(order);
        }
        catch {
            return null;
        }
    },
    async reschedule(id, expectedDelivery) {
        return this.update(id, { expectedDelivery });
    },
    async updatePaymentStatus(id) {
        // This is now handled by the backend automatically
        const order = await this.get(id);
        return order ?? null;
    },
    async remove(id) {
        try {
            await api_client_1.ordersApi.delete(id);
            return true;
        }
        catch {
            return false;
        }
    },
};
