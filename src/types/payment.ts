/**
 * Payment domain type
 */

export type PaymentMethod = "cash" | "upi" | "card" | "bank" | "online";

export type PaymentType = "advance" | "partial" | "final" | "refund";

export type PaymentStatus = "unpaid" | "partial" | "paid" | "refunded";

export interface Payment {
  id: string;
  orderId: string;
  orderNumber: string;
  customerName: string;
  customerPhone?: string;
  amount: number;
  method: PaymentMethod;
  paymentType: PaymentType;
  paidAt: string;
  receiptNumber: string;
  transactionReference?: string;
  notes?: string;
  isRefunded?: boolean;
  refundedAt?: string;
}

export interface PaymentFormInput {
  orderId: string;
  amount: number;
  method: PaymentMethod;
  paymentType: PaymentType;
  paidAt: string;
  transactionReference?: string;
  notes?: string;
}

export interface PaymentSummary {
  orderId: string;
  orderNumber: string;
  customerName: string;
  totalAmount: number;
  totalPaid: number;
  outstanding: number;
  status: PaymentStatus;
}

export interface PaymentStats {
  totalOrderValue: number;
  totalReceived: number;
  totalPending: number;
  receivedToday: number;
  receivedThisMonth: number;
  fullyPaidOrders: number;
  partiallyPaidOrders: number;
  unpaidOrders: number;
}
