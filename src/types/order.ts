/**
 * Order domain type
 */

import type { PaymentStatus } from "@/types/payment";

export type OrderStatus = "draft" | "confirmed" | "in_progress" | "ready" | "delivered" | "cancelled";

export interface Order {
  id: string;
  orderNumber: string;
  customerId: string;
  garmentType: string;
  measurementId?: string;
  status: OrderStatus;
  expectedDelivery: string;
  actualDelivery?: string;
  totalAmount: number;
  depositAmount: number;
  totalPaid: number;
  outstanding: number;
  paymentStatus: PaymentStatus;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface OrderFormInput {
  customerId: string;
  garmentType: string;
  measurementId?: string;
  status: OrderStatus;
  expectedDelivery: string;
  totalAmount: number;
  depositAmount: number;
  totalPaid?: number;
  outstanding?: number;
  paymentStatus?: PaymentStatus;
  notes?: string;
}

export interface OrderSummary {
  id: string;
  orderNumber: string;
  customerName: string;
  garmentType: string;
  status: OrderStatus;
  expectedDelivery: string;
  totalAmount: number;
  depositAmount: number;
  totalPaid: number;
  outstanding: number;
  paymentStatus: PaymentStatus;
}

export interface OrderItem {
  id: string;
  orderId: string;
  garmentType: string;
  quantity: number;
  unitPrice: number;
  notes?: string;
}
