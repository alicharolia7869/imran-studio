/**
 * Notification domain type
 */

export type NotificationType =
  | "delivery_due_today"
  | "delivery_due_tomorrow"
  | "delivery_overdue"
  | "order_ready_for_delivery"
  | "new_customer"
  | "new_order"
  | "payment_received"
  | "pending_payment_reminder";

export type NotificationPriority = "low" | "medium" | "high" | "urgent";

export interface Notification {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  priority: NotificationPriority;
  isRead: boolean;
  createdAt: string;
  readAt?: string;
  // Related entity references for navigation
  relatedCustomerId?: string;
  relatedOrderId?: string;
  relatedPaymentId?: string;
}

export interface NotificationPreferences {
  deliveryReminders: boolean;
  overdueDeliveryAlerts: boolean;
  paymentNotifications: boolean;
  orderStatusNotifications: boolean;
}

export interface SearchResult {
  id: string;
  type: "customer" | "order" | "payment" | "delivery" | "measurement";
  title: string;
  subtitle: string;
  description?: string;
  route: string;
  data: any;
}

export interface SearchCategory {
  category: string;
  results: SearchResult[];
}