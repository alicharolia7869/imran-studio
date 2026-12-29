import { deliveriesApi, ordersApi, customersApi } from "@/lib/api-client";
import type { Delivery } from "@/types/delivery";
import type { Order } from "@/types/order";
import type { Customer } from "@/types/customer";

export interface DeliveryCreateInput {
  orderId: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
  expectedDelivery: string;
  notes?: string;
}

export interface DeliveryScheduleInput {
  orderId: string;
  expectedDelivery: string;
  notes?: string;
}

export interface StoredDelivery extends Delivery {
  createdAt: string;
  updatedAt: string;
}

function mapApiDelivery(apiDelivery: any): StoredDelivery {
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

function withComputedStatus(delivery: StoredDelivery): StoredDelivery {
  if (delivery.status === "delivered" || delivery.actualDelivery) {
    return { ...delivery, status: "delivered" };
  }
  const today = new Date().toISOString().slice(0, 10);
  const expected = delivery.expectedDelivery.slice(0, 10);
  return { ...delivery, status: expected < today ? "overdue" : delivery.status };
}

export const deliveryService = {
  async list(): Promise<StoredDelivery[]> {
    const result = await deliveriesApi.list();
    const list = ((result || []).map(mapApiDelivery) || []).map(withComputedStatus) as StoredDelivery[];
    return list.sort((a, b) => a.expectedDelivery.localeCompare(b.expectedDelivery));
  },

  async get(id: string): Promise<StoredDelivery | undefined> {
    try {
      const delivery = await deliveriesApi.get(id);
      return withComputedStatus(mapApiDelivery(delivery));
    } catch {
      return undefined;
    }
  },

  async getByOrder(orderId: string): Promise<StoredDelivery | undefined> {
    const result = await deliveriesApi.list({ orderId });
    const delivery = (result || [])[0];
    return delivery ? withComputedStatus(mapApiDelivery(delivery)) : undefined;
  },

  async schedule(input: DeliveryScheduleInput): Promise<StoredDelivery> {
    if (!input.orderId) throw new Error("Please select an order to schedule");
    if (!input.expectedDelivery || Number.isNaN(new Date(input.expectedDelivery).getTime())) {
      throw new Error("A valid delivery date is required");
    }

    const order = await ordersApi.get(input.orderId);
    if (!order) throw new Error("Order not found. It may have been removed.");
    if (order.status === "cancelled") throw new Error("Cancelled orders cannot be scheduled for delivery");
    if (order.status === "delivered") throw new Error("This order is already delivered");

    const existing = await this.getByOrder(input.orderId);
    if (existing) {
      const delivery = await deliveriesApi.update(existing.id, {
        expected_delivery: input.expectedDelivery,
        notes: input.notes?.trim() || existing.notes,
        status: "pending",
      });
      return withComputedStatus(mapApiDelivery(delivery));
    }

    const customer = await customersApi.get(order.customer_id);
    const delivery = await deliveriesApi.create({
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

  async create(input: DeliveryCreateInput): Promise<StoredDelivery> {
    return this.schedule({
      orderId: input.orderId,
      expectedDelivery: input.expectedDelivery,
      notes: input.notes,
    });
  },

  async reschedule(id: string, expectedDelivery: string): Promise<StoredDelivery | null> {
    if (!expectedDelivery || Number.isNaN(new Date(expectedDelivery).getTime())) {
      throw new Error("A valid delivery date is required");
    }
    const delivery = await deliveriesApi.update(id, {
      expected_delivery: expectedDelivery,
      status: "pending",
    });
    if (!delivery) return null;
    if (delivery.status === "delivered") {
      throw new Error("Delivered records cannot be rescheduled");
    }
    return withComputedStatus(mapApiDelivery(delivery));
  },

  async markDelivered(id: string, deliveredAt?: string): Promise<StoredDelivery | null> {
    const actual = deliveredAt || new Date().toISOString();
    const delivery = await deliveriesApi.markDelivered(id, actual);
    if (!delivery) return null;
    return withComputedStatus(mapApiDelivery(delivery));
  },

  async markOrderDelivered(orderId: string, deliveredAt?: string): Promise<void> {
    const actual = deliveredAt || new Date().toISOString();
    const existing = await this.getByOrder(orderId);
    if (existing) {
      await deliveriesApi.update(existing.id, {
        status: "delivered",
        actual_delivery: actual,
      });
    }
    await ordersApi.updateStatus(orderId, "delivered");
  },
};
