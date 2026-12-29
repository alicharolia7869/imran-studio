"use client";

import * as React from "react";
import { useState, useEffect, useRef, useCallback } from "react";
import { X, Bell, Check, CheckCheck, Loader2, Truck, CheckCircle2, UserPlus, ShoppingBag, CreditCard, AlertCircle, Clock } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatDate, formatRelativeDate } from "@/lib/utils";
import { notificationService } from "@/services/notification.service";
import type { Notification, NotificationType } from "@/types";
import { useRouter } from "next/navigation";

interface NotificationCenterProps {
  onClose: () => void;
  fullScreen?: boolean;
}

const typeIcons: Record<NotificationType, React.ReactNode> = {
  delivery_due_today: <Truck className="h-4 w-4 text-warning-700" />,
  delivery_due_tomorrow: <Truck className="h-4 w-4 text-accent-gold" />,
  delivery_overdue: <Truck className="h-4 w-4 text-danger-500" />,
  order_ready_for_delivery: <CheckCircle2 className="h-4 w-4 text-success-500" />,
  new_customer: <UserPlus className="h-4 w-4 text-secondary-text" />,
  new_order: <ShoppingBag className="h-4 w-4 text-accent-gold" />,
  payment_received: <CreditCard className="h-4 w-4 text-success-500" />,
  pending_payment_reminder: <AlertCircle className="h-4 w-4 text-warning-700" />,
};

const typeLabels: Record<NotificationType, string> = {
  delivery_due_today: "Delivery Due Today",
  delivery_due_tomorrow: "Delivery Due Tomorrow",
  delivery_overdue: "Overdue Delivery",
  order_ready_for_delivery: "Order Ready for Delivery",
  new_customer: "New Customer",
  new_order: "New Order",
  payment_received: "Payment Received",
  pending_payment_reminder: "Pending Payment Reminder",
};

const priorityColors: Record<string, string> = {
  urgent: "bg-danger-10 text-danger-500 border-danger-10",
  high: "bg-warning-10 text-warning-700 border-warning-10",
  medium: "bg-accent-gold/10 text-accent-gold border-accent-gold/30",
  low: "bg-bg-input text-secondary-text border-input-border",
};

export function NotificationCenter({ onClose, fullScreen = false }: NotificationCenterProps) {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const searchRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  const loadNotifications = useCallback(async () => {
    try {
      const [data, count] = await Promise.all([
        notificationService.list(),
        notificationService.getUnreadCount(),
      ]);
      setNotifications(data);
      setUnreadCount(count);
    } catch (error) {
      console.error("Failed to load notifications:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadNotifications();
    // Initialize smart notifications
    notificationService.initialize().then(loadNotifications);
  }, [loadNotifications]);

  const handleMarkAsRead = async (id: string) => {
    try {
      await notificationService.markAsRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, isRead: true, readAt: new Date().toISOString() } : n))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch (error) {
      console.error("Failed to mark as read:", error);
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      const count = await notificationService.markAllAsRead();
      setNotifications((prev) =>
        prev.map((n) => ({ ...n, isRead: true, readAt: new Date().toISOString() }))
      );
      setUnreadCount(0);
    } catch (error) {
      console.error("Failed to mark all as read:", error);
    }
  };

  const handleClear = async (id: string) => {
    try {
      await notificationService.clear(id);
      setNotifications((prev) => prev.filter((n) => n.id !== id));
      if (notifications.find((n) => n.id === id)?.isRead === false) {
        setUnreadCount((prev) => Math.max(0, prev - 1));
      }
    } catch (error) {
      console.error("Failed to clear notification:", error);
    }
  };

  const handleNavigate = (notification: Notification) => {
    if (!notification.isRead) {
      handleMarkAsRead(notification.id);
    }
    // Navigation will be handled by parent via router
    onClose();
    if (notification.relatedOrderId) {
      router.push(`/orders/${notification.relatedOrderId}`);
    } else if (notification.relatedCustomerId) {
      router.push(`/customers/${notification.relatedCustomerId}`);
    } else if (notification.relatedPaymentId) {
      router.push(`/payments`);
    }
  };

  const filteredNotifications = notifications.filter((n) =>
    filter === "unread" ? !n.isRead : true
  );

  if (loading) {
    return (
      <div className={cn(
        "bg-bg-card rounded-xl shadow-lg border border-input-border overflow-hidden",
        fullScreen ? "fixed inset-0 z-50 flex flex-col" : "fixed top-16 right-4 z-50 w-80 md:w-96 max-h-[85vh]"
      )}
    >
        <div className="p-4 border-b border-input-border">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-foreground">Notifications</h3>
            <span className="text-sm text-muted-text">Loading...</span>
          </div>
        </div>
        <div className="max-h-96 overflow-y-auto p-4">
          <div className="flex flex-col items-center justify-center h-32">
            <Loader2 className="h-6 w-6 animate-spin text-accent-gold" />
            <p className="text-sm text-muted-text mt-2">Loading notifications...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={cn(
      "bg-bg-card rounded-xl shadow-lg border border-input-border overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200",
      fullScreen ? "fixed inset-0 z-50 flex flex-col" : "fixed top-16 right-4 z-50 w-80 md:w-96 max-h-[85vh]"
    )}
  >
      {/* Header */}
      <div className="p-4 border-b border-input-border flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Bell className="h-5 w-5 text-secondary-text" />
          <h3 className="font-semibold text-foreground">Notifications</h3>
          {unreadCount > 0 && (
            <span className="bg-accent-gold text-button-text text-xs font-medium px-2 py-0.5 rounded-full">
              {unreadCount}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value as "all" | "unread")}
            className="text-xs border border-input-border rounded px-2 py-1 bg-bg-card"
            aria-label="Filter notifications"
          >
            <option value="all">All</option>
            <option value="unread">Unread only</option>
          </select>
          <button
            onClick={onClose}
            className="p-1 rounded-md text-muted-text hover:bg-bg-input hover:text-foreground transition-colors"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Actions */}
      {unreadCount > 0 && (
        <div className="px-4 py-2 border-b border-input-border">
          <button
            onClick={handleMarkAllAsRead}
            className="text-sm text-secondary-text hover:text-foreground font-medium flex items-center gap-1"
          >
            <CheckCheck className="h-3 w-3" />
            Mark all as read
          </button>
        </div>
      )}

      {/* List */}
      <div className="max-h-96 overflow-y-auto">
        {filteredNotifications.length === 0 ? (
          <div className="p-8 text-center">
            <Bell className="h-12 w-12 text-muted-text mx-auto mb-3" />
            <p className="text-muted-text text-sm">
              {filter === "unread" ? "No unread notifications" : "No notifications yet"}
            </p>
            <p className="text-muted-text text-xs mt-1">
              {filter === "unread" ? "All caught up!" : "Notifications will appear here"}
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-bg-border" role="list" aria-label="Notifications">
            {filteredNotifications.map((notification) => (
              <li
                key={notification.id}
                className={cn(
                  "p-3 hover:bg-bg-input transition-colors cursor-pointer relative",
                  !notification.isRead && "bg-accent-gold/10/30"
                )}
                onClick={() => handleNavigate(notification)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    handleNavigate(notification);
                  }
                }}
              >
                <div className="flex gap-3">
                  <div className="flex-shrink-0 mt-0.5">
                    {typeIcons[notification.type]}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 flex-1 min-w-0">
                        <span className="font-medium text-foreground text-sm truncate">
                          {notification.title}
                        </span>
                        <span
                          className={cn(
                            "text-[10px] font-medium px-1.5 py-0.5 rounded whitespace-nowrap flex-shrink-0",
                            priorityColors[notification.priority]
                          )}
                        >
                          {notification.priority.toUpperCase()}
                        </span>
                      </div>
                      {!notification.isRead && (
                        <div className="w-2 h-2 rounded-full bg-accent-gold flex-shrink-0 mt-1" />
                      )}
                    </div>
                    <p className="text-sm text-secondary-text mt-1 line-clamp-2">{notification.message}</p>
                    <div className="flex items-center gap-2 mt-2 text-xs text-muted-text">
                      <Clock className="h-3 w-3" />
                      <span>{formatRelativeDate(notification.createdAt)}</span>
                      {notification.readAt && (
                        <>
                          <span>â€¢</span>
                          <span>Read: {formatDate(notification.readAt)}</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>
                {/* Action buttons on hover */}
                <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                  {!notification.isRead && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleMarkAsRead(notification.id);
                      }}
                      className="p-1 rounded text-muted-text hover:text-secondary-text hover:bg-bg-input transition-colors pointer-events-auto"
                      aria-label="Mark as read"
                    >
                      <Check className="h-3 w-3" />
                    </button>
                  )}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleClear(notification.id);
                    }}
                    className="p-1 rounded text-muted-text hover:text-danger-500 hover:bg-bg-input transition-colors pointer-events-auto"
                    aria-label="Dismiss"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Footer */}
      {filteredNotifications.length > 0 && (
        <div className="p-3 border-t border-input-border bg-bg-input">
          <p className="text-xs text-muted-text text-center">
            {notifications.length} total {notifications.length === 1 ? "notification" : "notifications"}
            {unreadCount > 0 && <span className="ml-2">â€¢ {unreadCount} unread</span>}
          </p>
        </div>
      )}
    </div>
  );
}


