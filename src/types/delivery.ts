/**
 * Delivery domain type
 */

export interface Delivery {
  id: string;
  orderId: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
  expectedDelivery: string;
  actualDelivery?: string;
  status: "pending" | "out_for_delivery" | "delivered" | "overdue";
  notes?: string;
}
