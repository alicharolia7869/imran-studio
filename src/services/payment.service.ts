import { paymentsApi, ordersApi, customersApi } from "@/lib/api-client";
import type { Payment, PaymentFormInput, PaymentSummary, PaymentStats, PaymentStatus } from "@/types";
import type { Order } from "@/types/order";

function mapApiPayment(apiPayment: any): Payment {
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

export const paymentService = {
  async list(): Promise<Payment[]> {
    const result = await paymentsApi.list();
    return (result || []).map(mapApiPayment);
  },

  async get(id: string): Promise<Payment | undefined> {
    try {
      const payment = await paymentsApi.get(id);
      return mapApiPayment(payment);
    } catch {
      return undefined;
    }
  },

  async listByOrder(orderId: string): Promise<Payment[]> {
    const result = await paymentsApi.list({ orderId });
    return (result || []).map(mapApiPayment);
  },

  async listByCustomer(customerId: string): Promise<Payment[]> {
    const ordersResult = await ordersApi.list({ customerId });
    const orderIds = (ordersResult || []).map((o: any) => o.id);
    if (orderIds.length === 0) return [];
    
    // Fetch payments for each order
    const allPayments: Payment[] = [];
    for (const orderId of orderIds) {
      const result = await paymentsApi.list({ orderId });
      allPayments.push(...((result || []).map(mapApiPayment)));
    }
    return allPayments.sort((a, b) => b.paidAt.localeCompare(a.paidAt));
  },

  async create(input: PaymentFormInput): Promise<Payment> {
    if (!input.orderId) {
      throw new Error("Please select an order");
    }
    if (!Number.isFinite(input.amount) || input.amount <= 0) {
      throw new Error("Payment amount must be greater than zero");
    }
    if (!input.paidAt || Number.isNaN(new Date(input.paidAt).getTime())) {
      throw new Error("A valid payment date is required");
    }

    const payment = await ordersApi.payments.create(input.orderId, {
      amount: input.amount,
      method: input.method,
      payment_type: input.paymentType,
      paid_at: input.paidAt,
      transaction_reference: input.transactionReference?.trim(),
      notes: input.notes?.trim(),
    });

    return mapApiPayment(payment);
  },

  async refund(id: string): Promise<boolean> {
    try {
      await paymentsApi.refund(id);
      return true;
    } catch {
      return false;
    }
  },

  async getSummary(orderId: string): Promise<PaymentSummary | null> {
    try {
      const summary = await paymentsApi.get(`/orders/${orderId}/summary`);
      return summary;
    } catch {
      // Fallback: compute from order
      const order = await ordersApi.get(orderId);
      if (!order) return null;
      
      const paymentsResult = await paymentsApi.list({ orderId });
      const orderPayments: Payment[] = (paymentsResult || []).map(mapApiPayment);
      const totalPaid = orderPayments.filter(p => !p.isRefunded).reduce((sum, p) => sum + p.amount, 0);
      const outstanding = Math.max(0, order.total_amount - totalPaid);

      let status: PaymentStatus = "unpaid";
      if (order.total_amount > 0 && totalPaid >= order.total_amount - 0.01) {
        status = "paid";
      } else if (totalPaid > 0.01) {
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

  async getStats(): Promise<PaymentStats> {
    const ordersResult = await ordersApi.list();
    const allOrders: { id: string; status: string; total_amount: number }[] = ordersResult || [];
    const paymentsResult = await paymentsApi.list();
    const allPayments: { amount: number; is_refunded: boolean; order_id: string; paid_at: string }[] = (paymentsResult || []).map(mapApiPayment);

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
      if (order.total_amount <= 0) continue;
      const orderPayments = allPayments.filter(p => p.order_id === order.id && !p.is_refunded);
      const paid = orderPayments.reduce((sum, p) => sum + p.amount, 0);
      if (paid >= order.total_amount - 0.01) fullyPaidOrders += 1;
      else if (paid > 0.01) partiallyPaidOrders += 1;
      else unpaidOrders += 1;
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
