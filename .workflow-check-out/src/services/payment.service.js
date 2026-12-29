"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.paymentService = void 0;
const api_client_1 = require("@/lib/api-client");
function mapApiPayment(apiPayment) {
    return {
        id: apiPayment.id,
        orderId: apiPayment.order_id,
        orderNumber: apiPayment.order_number,
        customerName: apiPayment.customer_name,
        customerPhone: apiPayment.customer_phone,
        amount: apiPayment.amount,
        method: apiPayment.method,
        paymentType: apiPayment.payment_type,
        paidAt: apiPayment.paid_at,
        receiptNumber: apiPayment.receipt_number,
        transactionReference: apiPayment.transaction_reference,
        notes: apiPayment.notes,
        isRefunded: apiPayment.is_refunded,
        refundedAt: apiPayment.refunded_at,
    };
}
exports.paymentService = {
    async list() {
        const result = await api_client_1.paymentsApi.list();
        return result.payments?.map(mapApiPayment) || [];
    },
    async get(id) {
        try {
            const payment = await api_client_1.paymentsApi.get(id);
            return mapApiPayment(payment);
        }
        catch {
            return undefined;
        }
    },
    async listByOrder(orderId) {
        const result = await api_client_1.paymentsApi.list({ orderId });
        return result.payments?.map(mapApiPayment) || [];
    },
    async listByCustomer(customerId) {
        const ordersResult = await api_client_1.ordersApi.list({ customerId });
        const orderIds = (ordersResult.orders || []).map((o) => o.id);
        if (orderIds.length === 0)
            return [];
        // Fetch payments for each order
        const allPayments = [];
        for (const orderId of orderIds) {
            const result = await api_client_1.paymentsApi.list({ orderId });
            allPayments.push(...(result.payments?.map(mapApiPayment) || []));
        }
        return allPayments.sort((a, b) => b.paidAt.localeCompare(a.paidAt));
    },
    async create(input) {
        if (!input.orderId) {
            throw new Error("Please select an order");
        }
        if (!Number.isFinite(input.amount) || input.amount <= 0) {
            throw new Error("Payment amount must be greater than zero");
        }
        if (!input.paidAt || Number.isNaN(new Date(input.paidAt).getTime())) {
            throw new Error("A valid payment date is required");
        }
        const payment = await api_client_1.ordersApi.payments.create(input.orderId, {
            amount: input.amount,
            method: input.method,
            payment_type: input.paymentType,
            paid_at: input.paidAt,
            transaction_reference: input.transactionReference?.trim(),
            notes: input.notes?.trim(),
        });
        return mapApiPayment(payment);
    },
    async refund(id) {
        try {
            await api_client_1.paymentsApi.refund(id);
            return true;
        }
        catch {
            return false;
        }
    },
    async getSummary(orderId) {
        try {
            const summary = await api_client_1.paymentsApi.get(`/orders/${orderId}/summary`);
            return summary;
        }
        catch {
            // Fallback: compute from order
            const order = await api_client_1.ordersApi.get(orderId);
            if (!order)
                return null;
            const paymentsResult = await api_client_1.paymentsApi.list({ orderId });
            const orderPayments = paymentsResult.payments?.map(mapApiPayment) || [];
            const totalPaid = orderPayments.filter(p => !p.isRefunded).reduce((sum, p) => sum + p.amount, 0);
            const outstanding = Math.max(0, order.total_amount - totalPaid);
            let status = "unpaid";
            if (order.total_amount > 0 && totalPaid >= order.total_amount - 0.01) {
                status = "paid";
            }
            else if (totalPaid > 0.01) {
                status = "partial";
            }
            return {
                orderId,
                orderNumber: order.order_number,
                customerName: order.customer_id,
                totalAmount: order.total_amount,
                totalPaid,
                outstanding,
                status,
            };
        }
    },
    async getStats() {
        const ordersResult = await api_client_1.ordersApi.list();
        const allOrders = ordersResult.orders || [];
        const paymentsResult = await api_client_1.paymentsApi.list();
        const allPayments = paymentsResult.payments?.map(mapApiPayment) || [];
        const today = new Date();
        const todayKey = today.toISOString().slice(0, 10);
        const activeOrders = allOrders.filter((order) => order.status !== "cancelled");
        const totalOrderValue = activeOrders.reduce((sum, order) => sum + order.total_amount, 0);
        const totalReceived = allPayments.filter(p => !p.is_refunded).reduce((sum, p) => sum + p.amount, 0);
        const totalPending = activeOrders.reduce((sum, order) => {
            const orderPayments = allPayments.filter(p => p.order_id === order.id && !p.is_refunded);
            const paid = orderPayments.reduce((sum, p) => sum + p.amount, 0);
            return sum + Math.max(0, order.total_amount - paid);
        }, 0);
        const receivedToday = allPayments
            .filter(p => !p.is_refunded && p.paid_at.startsWith(todayKey))
            .reduce((sum, p) => sum + p.amount, 0);
        let fullyPaidOrders = 0;
        let partiallyPaidOrders = 0;
        let unpaidOrders = 0;
        for (const order of activeOrders) {
            if (order.total_amount <= 0)
                continue;
            const orderPayments = allPayments.filter(p => p.order_id === order.id && !p.is_refunded);
            const paid = orderPayments.reduce((sum, p) => sum + p.amount, 0);
            if (paid >= order.total_amount - 0.01)
                fullyPaidOrders += 1;
            else if (paid > 0.01)
                partiallyPaidOrders += 1;
            else
                unpaidOrders += 1;
        }
        return {
            totalOrderValue,
            totalReceived,
            totalPending,
            receivedToday,
            receivedThisMonth: totalReceived,
            fullyPaidOrders,
            partiallyPaidOrders,
            unpaidOrders,
        };
    },
};
