/**
 * Customer order tracking domain types.
 *
 * Tracking access is granted via an unpredictable, non-sequential token that is
 * scoped to a single order, optionally expires, and can be revoked. Internal
 * database IDs are never used as access credentials.
 */

export type TrackingAccessStatus = "active" | "expired" | "revoked";

export interface OrderTrackingAccess {
  id: string;
  orderId: string;
  customerId: string;
  token: string;
  expiresAt: string;
  revokedAt?: string | null;
  accessCount: number;
  lastAccessedAt?: string | null;
  ip?: string | null;
  userAgent?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface OrderTrackingAccessLog {
  id: string;
  trackingAccessId: string;
  orderId: string;
  customerId: string;
  accessedAt: string;
  ip?: string | null;
  userAgent?: string | null;
  success: boolean;
}

export interface CreateTrackingAccessInput {
  orderId: string;
  customerId: string;
  expiresInDays?: number;
}

export interface TrackingAccessStatusInfo {
  status: TrackingAccessStatus;
  isValid: boolean;
  reason?: string;
}

export interface CustomerOrderView {
  orderNumber: string;
  customerName: string;
  customerPhone?: string | null;
  garmentType: string;
  quantity?: number | null;
  status: string;
  statusLabel: string;
  createdAt: string;
  expectedDelivery: string;
  actualDelivery?: string | null;
  totalAmount: number;
  totalPaid: number;
  outstanding: number;
  paymentStatus: string;
  depositAmount: number;
  notes?: string | null;
  measurementConfirmed: boolean;
  items: OrderTrackingItem[];
  delivery: CustomerOrderDelivery | null;
  statusHistory: OrderTrackingStatusHistory[];
}

export interface OrderTrackingItem {
  garmentType: string;
  quantity: number;
  unitPrice: number;
  notes?: string | null;
}

export interface CustomerOrderDelivery {
  expectedDelivery: string;
  actualDelivery?: string | null;
  status: string;
  deliveryAddress?: string | null;
  notes?: string | null;
}

export interface OrderTrackingStatusHistory {
  previousStatus?: string | null;
  newStatus: string;
  changedAt: string;
  reason?: string | null;
}

export interface TrackingTimelineStage {
  key: string;
  label: string;
  description: string;
  status: string;
  reached: boolean;
  current: boolean;
  timestamp?: string | null;
}
