import { ordersApi, paymentsApi } from "@/lib/api-client";
import type { Order, OrderFormInput, OrderStatus } from "@/types/order";

function mapApiOrder(apiOrder: any): Order {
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

export const orderService = {
  async list(): Promise<Order[]> {
    const result = await ordersApi.list();
    return (result || []).map(mapApiOrder);
  },

  async get(id: string): Promise<Order | undefined> {
    if (!id) return undefined;
    try {
      const order = await ordersApi.get(id);
      return mapApiOrder(order);
    } catch {
      return undefined;
    }
  },

  async listByCustomer(customerId: string): Promise<Order[]> {
    const result = await ordersApi.list({ customerId });
    return (result || []).map(mapApiOrder);
  },

  async listByStatus(status: OrderStatus): Promise<Order[]> {
    const result = await ordersApi.list({ status });
    return (result || []).map(mapApiOrder);
  },

  async create(input: OrderFormInput): Promise<Order> {
    const order = await ordersApi.create({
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

  async updateStatus(id: string, status: OrderStatus, deliveredAt?: string): Promise<Order | null> {
    try {
      const order = await ordersApi.updateStatus(id, status, undefined, undefined);
      return mapApiOrder(order);
    } catch {
      return null;
    }
  },

  async update(id: string, input: Partial<OrderFormInput>): Promise<Order | null> {
    try {
      const updateData: any = {};
      if (input.garmentType) updateData.garment_type = input.garmentType;
      if (input.measurementId !== undefined) updateData.measurement_id = input.measurementId;
      if (input.expectedDelivery) updateData.expected_delivery = input.expectedDelivery;
      if (input.totalAmount !== undefined) updateData.total_amount = input.totalAmount;
      if (input.notes !== undefined) updateData.notes = input.notes;

      const order = await ordersApi.update(id, updateData);
      return mapApiOrder(order);
    } catch {
      return null;
    }
  },

  async reschedule(id: string, expectedDelivery: string): Promise<Order | null> {
    return this.update(id, { expectedDelivery });
  },

  async updatePaymentStatus(id: string): Promise<Order | null> {
    // This is now handled by the backend automatically
    const order = await this.get(id);
    return order ?? null;
  },

  async remove(id: string): Promise<boolean> {
    try {
      await ordersApi.delete(id);
      return true;
    } catch {
      return false;
    }
  },
};
