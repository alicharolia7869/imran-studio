"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { CustomerShell } from "@/components/layout/customer-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  cn,
  formatCurrency,
  formatDate,
  getDaysRemaining,
  getOrderStatusConfig,
  getPaymentStatusBadge,
  isOverdue,
} from "@/lib/utils";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Truck,
  AlertCircle,
} from "lucide-react";
import type { CustomerOrderView } from "@/types";

const STAGE_KEYS: Array<{
  key: string;
  label: string;
  description: string;
  status: string;
}> = [
  {
    key: "received",
    label: "Order Received",
    description: "Your stitching order has been recorded at Imran Studio.",
    status: "draft",
  },
  {
    key: "confirmed",
    label: "Measurements Confirmed",
    description: "Your measurements and fabric choices have been confirmed.",
    status: "confirmed",
  },
  {
    key: "stitching",
    label: "Stitching In Progress",
    description: "Cutting and stitching of your garment is underway.",
    status: "in_progress",
  },
  {
    key: "ready",
    label: "Ready for Delivery",
    description: "Your garment is finished, quality-checked and ready for delivery.",
    status: "ready",
  },
  {
    key: "delivered",
    label: "Delivered",
    description: "Your order has been handed over to you.",
    status: "delivered",
  },
];

const STAGE_TIMESTAMP_KEY: Record<string, string> = {
  received: "createdAt",
  confirmed: "confirmed",
  stitching: "in_progress",
  ready: "ready",
  delivered: "actualDelivery",
};

type BadgeVariant =
  | "default"
  | "secondary"
  | "destructive"
  | "outline"
  | "gold"
  | "green"
  | "red"
  | "amber"
  | "blue";

const STATUS_BADGE_VARIANT: Record<string, BadgeVariant> = {
  draft: "secondary",
  confirmed: "blue",
  in_progress: "gold",
  ready: "gold",
  delivered: "green",
  cancelled: "red",
};

const PAYMENT_BADGE_VARIANT: Record<string, BadgeVariant> = {
  unpaid: "red",
  partial: "amber",
  paid: "green",
};

function statusIndex(status: string): number {
  switch (status) {
    case "draft":
      return 0;
    case "confirmed":
      return 1;
    case "in_progress":
      return 2;
    case "ready":
      return 3;
    case "delivered":
      return 4;
    default:
      return -1;
  }
}

export default function TrackingDashboardPage() {
  const { token } = useParams();
  const trackingToken = typeof token === "string" ? token : "";
  const [order, setOrder] = useState<CustomerOrderView | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<{ code: string; message: string } | null>(null);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const response = await fetch(`/api/tracking/verify/${encodeURIComponent(trackingToken)}`, {
          headers: { Accept: "application/json" },
          cache: "no-store",
        });
        const body = await response.json();

        if (!response.ok) {
          if (cancelled) return;
          setError({
            code: body?.error?.code || "UNKNOWN",
            message: body?.error?.message || "Unable to load your order.",
          });
          setOrder(null);
          return;
        }

        if (cancelled) return;
        setOrder(body?.data ?? null);
      } catch {
        if (cancelled) return;
        setError({
          code: "NETWORK_ERROR",
          message: "Unable to connect to the tracking service. Please try again later.",
        });
      } finally {
        if (cancelled) return;
        setLoading(false);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [trackingToken]);

  if (loading) {
    return (
      <CustomerShell>
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <div className="animate-pulse rounded-full h-10 w-10 bg-bg-input mb-3" />
          <p className="text-secondary-text text-sm">Loading your order...</p>
        </div>
      </CustomerShell>
    );
  }

  if (error) {
    let title = "Unable to load order";
    let description = error.message;
    const showHome = true;

    if (error.code === "EXPIRED") {
      title = "Tracking link has expired";
      description =
        "This tracking reference is no longer valid. Please contact Imran Studio to request a new tracking link.";
    } else if (error.code === "REVOKED") {
      title = "Tracking link has been revoked";
      description =
        "This tracking reference has been revoked by the studio. Please contact Imran Studio for assistance.";
    } else if (error.code === "NOT_FOUND" || error.code === "INVALID_TOKEN") {
      title = "Invalid tracking reference";
      description = "The tracking reference you entered could not be found. Please check it and try again.";
    }

    return (
      <CustomerShell>
        <div className="flex flex-col items-center justify-center py-24 text-center max-w-xl mx-auto">
          <div className="w-16 h-16 rounded-full bg-danger-10 flex items-center justify-center mb-4">
            <AlertCircle className="h-8 w-8 text-danger-500" />
          </div>
          <h2 className="text-xl font-bold text-foreground mb-2">{title}</h2>
          <p className="text-secondary-text mb-6">{description}</p>
          {showHome && (
            <Button variant="navy" asChild onClick={() => {}}>
              <Link href="/track">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Tracking
              </Link>
            </Button>
          )}
        </div>
      </CustomerShell>
    );
  }

  if (!order) {
    return (
      <CustomerShell>
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <div className="text-muted-text">No order data available.</div>
        </div>
      </CustomerShell>
    );
  }

  const currentIndex = statusIndex(order.status);
  const isCancelled = order.status === "cancelled";
  const isDelivered = order.status === "delivered";

  // Build timeline stages with real timestamps from order records.
  const timeline: Array<{
    key: string;
    label: string;
    description: string;
    reached: boolean;
    current: boolean;
    timestamp?: string | null;
  }> = STAGE_KEYS.map((stage, index) => {
    const reached = currentIndex >= 0 && index <= currentIndex;
    const current = currentIndex === index;
    const timestampKey = STAGE_TIMESTAMP_KEY[stage.key];
    let timestamp: string | null = null;
    if (timestampKey === "createdAt") {
      timestamp = order.createdAt;
    } else if (timestampKey === "actualDelivery") {
      timestamp = order.actualDelivery ?? null;
    } else {
      const historyEntry = (order.statusHistory || []).find((h) => h.newStatus === timestampKey);
      timestamp = historyEntry?.changedAt ?? null;
    }
    return {
      ...stage,
      reached,
      current,
      timestamp,
    };
  });

  const statusConfig = getOrderStatusConfig(order.status);
  const paymentBadge = getPaymentStatusBadge(order.paymentStatus);
  const progress = isCancelled ? 0 : Math.round(((currentIndex + 1) / STAGE_KEYS.length) * 100);
  const daysRemaining = getDaysRemaining(order.expectedDelivery);
  const overdue = order.status !== "delivered" && order.status !== "cancelled" && isOverdue(order.expectedDelivery);

  return (
    <CustomerShell>
      <div className="mb-6 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <Link href="/track">
          <Button variant="outline" size="sm" className="flex items-center gap-2">
            <ArrowLeft className="h-4 w-4" /> Back to Tracking
          </Button>
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-bold text-foreground text-lg">{order.orderNumber}</span>
          <Badge variant={STATUS_BADGE_VARIANT[order.status] ?? "secondary"}>
            {statusConfig.label}
          </Badge>
          <Badge variant={PAYMENT_BADGE_VARIANT[order.paymentStatus] ?? "secondary"}>
            {paymentBadge.label}
          </Badge>
        </div>
      </div>

      {/* Order Header Card */}
      <Card className="border-input-border shadow-sm">
        <CardContent className="p-6 sm:p-8">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 mb-6">
            <div>
              <div className="text-sm font-semibold text-secondary-text tracking-wider uppercase mb-1">
                Order Reference
              </div>
              <div className="text-xl font-bold text-foreground">{order.orderNumber}</div>
              <div className="text-sm text-muted-text mt-1">
                {order.customerName} Â· {order.garmentType}
              </div>
            </div>
            <div className="flex flex-col sm:flex-row gap-3 text-right sm:text-right">
              <div className={cn("text-sm font-medium", overdue ? "text-danger-500" : "text-secondary-text")}>
                {isDelivered
                  ? `Delivered ${formatDate(order.actualDelivery || order.expectedDelivery)}`
                  : overdue
                    ? `${Math.abs(daysRemaining)} day(s) overdue`
                    : daysRemaining === 0
                      ? "Due today"
                      : `Due in ${daysRemaining} day(s)`}
              </div>
              <div className="text-xs text-muted-text">Expected {formatDate(order.expectedDelivery)}</div>
            </div>
          </div>

          <div className="w-full bg-bg-secondary rounded-full h-2 mb-6">
            <div
              className={`h-2 rounded-full transition-all duration-700 ${
                isCancelled ? "bg-danger-500" : statusConfig.color.replace("text-", "bg-")
              }`}
              style={{ width: `${progress}%` }}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
            <div className="p-3 rounded-lg bg-bg-input border border-input-border">
              <div className="text-xs text-muted-text uppercase font-semibold">Order Placed</div>
              <div className="font-medium text-foreground">{formatDate(order.createdAt)}</div>
            </div>
            <div className="p-3 rounded-lg bg-bg-input border border-input-border">
              <div className="text-xs text-muted-text uppercase font-semibold">Expected Delivery</div>
              <div className="font-medium text-foreground">{formatDate(order.expectedDelivery)}</div>
            </div>
            <div className="p-3 rounded-lg bg-bg-input border border-input-border">
              <div className="text-xs text-muted-text uppercase font-semibold">Garment</div>
              <div className="font-medium text-foreground">{order.garmentType}</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Progress Timeline */}
      <Card className="border-input-border shadow-sm mt-6">
        <CardHeader>
          <CardTitle className="text-foreground">Order Progress</CardTitle>
        </CardHeader>
        <CardContent className="p-6 sm:p-8">
          <ol className="relative space-y-8 sm:space-y-0 sm:pl-12 border-l border-input-border">
            {timeline.map((stage) => {
              const reached = stage.reached;
              const current = stage.current;
              return (
                <li key={stage.key} className="relative pl-8 sm:pl-16">
                  <span
                    className={cn(
                      "absolute -left-[9px] top-2 flex h-5 w-5 items-center justify-center rounded-full border-2 bg-bg-card shadow-sm",
                      reached
                        ? current
                          ? "border-accent-gold bg-accent-gold"
                          : "border-accent-gold-hover bg-accent-gold-hover"
                        : "border-input-border"
                    )}
                  >
                    {reached && (
                      <span
                        className={cn(
                          "h-1.5 w-1.5 rounded-full",
                          current ? "bg-bg-card" : "bg-bg-card"
                        )}
                      />
                    )}
                  </span>
                  <div className={cn("font-medium mb-0.5", reached ? "text-foreground" : "text-muted-text")}>
                    {stage.label}
                    {current && (
                      <span className="ml-2 text-[10px] font-semibold rounded-full bg-bg-input px-2 py-0.5 text-secondary-text">
                        Current
                      </span>
                    )}
                    {!reached && !current && (
                      <span className="ml-2 text-[10px] font-semibold rounded-full bg-bg-input px-2 py-0.5 text-muted-text">
                        Upcoming
                      </span>
                    )}
                  </div>
                  <div className="text-sm text-muted-text">{stage.description}</div>
                  {stage.timestamp && (
                    <div className="text-xs text-muted-text mt-0.5 flex items-center gap-1">
                      <Clock className="h-3 w-3" /> {formatDate(stage.timestamp)}
                    </div>
                  )}
                  {!reached && !current && (
                    <div className="text-xs text-muted-text mt-0.5">Awaiting update</div>
                  )}
                  {isCancelled && stage.key === "delivered" && !reached && (
                    <div className="text-xs text-danger-500 mt-0.5">Order cancelled</div>
                  )}
                </li>
              );
            })}
          </ol>
          {isCancelled && (
            <div className="mt-4 rounded-lg border border-danger-10 bg-danger-10 p-3 text-sm text-danger-500 flex items-start gap-2">
              <AlertCircle className="h-4 w-4 mt-0.5" />
              <span>This order has been cancelled. No further progress updates will be made.</span>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Order Details, Delivery, Payment */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-6">
        <div className="lg:col-span-2 space-y-6">
          {/* Order Details */}
          <Card className="border-input-border shadow-sm">
            <CardHeader>
              <CardTitle className="text-foreground">Order Details</CardTitle>
            </CardHeader>
            <CardContent className="p-6 sm:p-8 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <div className="text-xs text-muted-text uppercase font-semibold">Customer</div>
                  <div className="font-medium text-foreground">{order.customerName}</div>
                </div>
                <div>
                  <div className="text-xs text-muted-text uppercase font-semibold">Phone</div>
                  <div className="font-medium text-foreground">{order.customerPhone || "Not provided"}</div>
                </div>
                <div className="col-span-2">
                  <div className="text-xs text-muted-text uppercase font-semibold">Garment Type</div>
                  <div className="font-medium text-foreground">{order.garmentType}</div>
                </div>
                <div className="col-span-2">
                  <div className="text-xs text-muted-text uppercase font-semibold">Quantity</div>
                  <div className="font-medium text-foreground">{order.quantity}</div>
                </div>
                <div className="col-span-2">
                  <div className="text-xs text-muted-text uppercase font-semibold">Measurements</div>
                  <div className={cn("font-medium text-foreground", order.measurementConfirmed ? "text-success-500" : "text-muted-text")}>
                    {order.measurementConfirmed ? "Confirmed" : "Not yet confirmed"}
                  </div>
                </div>
              </div>
              {order.items && order.items.length > 0 && (
                <div className="pt-4 border-t border-input-border">
                  <div className="text-xs font-semibold text-muted-text uppercase mb-2">Garment Specifications</div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                  {order.items.map((item, index) => (
                    <div key={`item-${index}`} className="rounded-lg border border-input-border p-3 bg-bg-input">
                        <div className="text-xs text-muted-text uppercase font-semibold">
                          {item.garmentType} Ã— {item.quantity}
                        </div>
                        <div className="text-sm text-secondary-text">{formatCurrency(item.unitPrice)} each</div>
                        {item.notes && (
                          <div className="mt-1 text-xs text-muted-text">{item.notes}</div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {order.notes && (
                <div className="pt-4 border-t border-input-border">
                  <div className="text-xs font-semibold text-muted-text uppercase mb-2">Order Notes</div>
                  <div className="text-sm text-secondary-text italic">{order.notes}</div>
                </div>
              )}
              <div className="pt-4 border-t border-input-border">
                <div className="text-xs font-semibold text-muted-text uppercase mb-2">Expected Completion</div>
                <div className="font-medium text-foreground">{formatDate(order.expectedDelivery)}</div>
              </div>
            </CardContent>
          </Card>

          {/* Delivery Tracking */}
          <Card className="border-input-border shadow-sm">
            <CardHeader>
              <CardTitle className="text-foreground">Delivery Tracking</CardTitle>
            </CardHeader>
            <CardContent className="p-6 sm:p-8 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <div className="text-xs text-muted-text uppercase font-semibold">Expected Delivery</div>
                  <div className="font-medium text-foreground">{formatDate(order.expectedDelivery)}</div>
                </div>
                <div>
                  <div className="text-xs text-muted-text uppercase font-semibold">Delivery Status</div>
                  <div className="font-medium text-foreground">
                    {isDelivered ? "Delivered" : order.status === "ready" ? "Ready for Delivery" : "Pending"}
                  </div>
                </div>
                <div className="col-span-2">
                  <div className="text-xs text-muted-text uppercase font-semibold">Delivery Address</div>
                  <div className="font-medium text-foreground">
                    {order.delivery?.deliveryAddress || "Address to be confirmed by the studio"}
                  </div>
                </div>
              </div>
              <div className="rounded-lg border border-input-border p-4 bg-bg-input">
                <div className="flex items-start gap-3">
                  {isDelivered ? (
                    <>
                      <CheckCircle2 className="h-5 w-5 text-success-500 mt-0.5" />
                      <div>
                        <div className="font-medium text-foreground">Delivery Confirmed</div>
                        <div className="text-sm text-secondary-text">
                          Your order was delivered on {formatDate(order.actualDelivery || order.expectedDelivery)}.
                        </div>
                      </div>
                    </>
                  ) : (
                    <>
                      <Truck className="h-5 w-5 text-muted-text mt-0.5" />
                      <div>
                        <div className="font-medium text-foreground">
                          {overdue ? "Delivery Pending (Overdue)" : "Delivery Pending"}
                        </div>
                        <div className="text-sm text-secondary-text">
                          Your garment is being prepared for delivery. The studio will contact you to confirm the delivery date and time.
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </div>
              <p className="text-xs text-muted-text">
                Live GPS tracking is not available. Please contact Imran Studio for delivery timing questions.
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Payment Summary */}
        <div className="space-y-6">
          <Card className="border-input-border shadow-sm">
            <CardHeader>
              <CardTitle className="text-foreground">Payment Summary</CardTitle>
            </CardHeader>
            <CardContent className="p-6 sm:p-8 space-y-4">
              <div className="space-y-3">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-text">Order Total</span>
                  <span className="font-medium text-foreground">{formatCurrency(order.totalAmount)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-text">Advance / Deposit</span>
                  <span className="font-medium text-success-500">
                    {formatCurrency(order.depositAmount)}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-text">Amount Paid</span>
                  <span className="font-medium text-success-500">{formatCurrency(order.totalPaid)}</span>
                </div>
                <div className="flex justify-between border-t border-input-border pt-2 text-sm">
                  <span className="text-secondary-text">Remaining Balance</span>
                  <span className="font-bold text-foreground">{formatCurrency(order.outstanding)}</span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant={PAYMENT_BADGE_VARIANT[order.paymentStatus] ?? "secondary"} className="text-accent-gold">
                  {paymentBadge.label}
                </Badge>
                {order.outstanding > 0 && (
                  <span className="text-xs text-danger-500 font-medium">
                    Balance due to the studio
                  </span>
                )}
              </div>
              <p className="text-xs text-muted-text">
                Payment summary shown is for your order only. Please clear any remaining balance with Imran Studio before or at delivery.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </CustomerShell>
  );
}



