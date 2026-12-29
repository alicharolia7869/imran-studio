"use client";

import * as React from "react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/empty-state";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { orderService } from "@/services/order.service";
import { customerService } from "@/services/customer.service";
import { deliveryService } from "@/services/delivery.service";
import { measurementService } from "@/services/measurement.service";
import { paymentService } from "@/services/payment.service";
import { trackingService } from "@/services/tracking.service";
import { whatsappService } from "@/services/whatsapp.service";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  CreditCard,
  Copy,
  Link as LinkIcon,
  User,
  Ruler,
  Truck,
  AlertCircle,
  Calendar,
  RefreshCw,
  ArrowRight,
  Shield,
} from "lucide-react";
import { cn, formatCurrency, formatDate, getDaysRemaining, getOrderStatusConfig, getPaymentStatusBadge, isOverdue } from "@/lib/utils";
import { toast } from "sonner";
import type { Customer, Measurement, Order } from "@/types";
import type { PaymentSummary } from "@/types/payment";

const PROGRESS: Record<string, number> = {
  draft: 10,
  confirmed: 30,
  in_progress: 55,
  ready: 85,
  delivered: 100,
  cancelled: 0,
};

const NEXT_STATUS: Record<string, { status: "confirmed" | "in_progress" | "ready"; label: string } | null> = {
  draft: { status: "confirmed", label: "Confirm Order" },
  confirmed: { status: "in_progress", label: "Start Stitching" },
  in_progress: { status: "ready", label: "Mark Ready for Delivery" },
  ready: null,
  delivered: null,
  cancelled: null,
};

const TIMELINE: Array<{ key: string; label: string; description: string }> = [
  { key: "placed", label: "Order Placed", description: "Order recorded in the studio" },
  { key: "confirmed", label: "Order Confirmed", description: "Fabric selected and cutting scheduled" },
  { key: "in_progress", label: "In Production", description: "Cutting and stitching underway" },
  { key: "ready", label: "Ready for Delivery", description: "Final fitting and finishing complete" },
  { key: "delivered", label: "Delivered", description: "Handed over to the customer" },
];

function reachedIndex(status: string): number {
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
      return 0;
  }
}

interface TrackingDetailPageProps {
  params: { id: string };
}

export default function TrackingDetailPage({ params }: TrackingDetailPageProps) {
  const router = useRouter();
  const orderId = params.id;

  const [order, setOrder] = React.useState<Order | null>(null);
  const [customer, setCustomer] = React.useState<Customer | null>(null);
  const [measurement, setMeasurement] = React.useState<Measurement | null>(null);
  const [summary, setSummary] = React.useState<PaymentSummary | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [working, setWorking] = React.useState(false);
  const [rescheduleDate, setRescheduleDate] = React.useState("");
  const [trackingAccess, setTrackingAccess] = React.useState<{
    id: string;
    token: string;
    expiresAt: string;
    revokedAt?: string | null | undefined;
    accessCount: number;
    lastAccessedAt?: string | null | undefined;
    createdAt: string;
  } | null>(null);
  const [trackingLogs, setTrackingLogs] = React.useState<any[]>([]);
  const [trackingLoading, setTrackingLoading] = React.useState(false);
  const [trackingAction, setTrackingAction] = React.useState<"generate" | "revoke" | null>(null);

  const loadTrackingAccess = React.useCallback(async () => {
    if (!orderId) return;
    setTrackingLoading(true);
    try {
      const access = await trackingService.getAccess(orderId);
      setTrackingAccess(access ?? null);
      if (access) {
        const logs = await trackingService.getLogs(access.id);
        setTrackingLogs(logs);
      } else {
        setTrackingLogs([]);
      }
    } catch {
      setTrackingAccess(null);
      setTrackingLogs([]);
    } finally {
      setTrackingLoading(false);
    }
  }, [orderId]);

  const handleGenerateTrackingAccess = async () => {
    if (!order || !customer) return;
    setTrackingAction("generate");
    try {
      const access = await trackingService.createAccess({
        orderId: order.id,
        customerId: order.customerId,
        expiresInDays: 30,
      });
      setTrackingAccess(access);
      const logs = await trackingService.getLogs(access.id);
      setTrackingLogs(logs);
      toast.success("Customer tracking link generated");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not generate tracking link");
    } finally {
      setTrackingAction(null);
    }
  };

  const handleRevokeTrackingAccess = async () => {
    if (!trackingAccess) return;
    setTrackingAction("revoke");
    try {
      await trackingService.revokeAccess(trackingAccess.id);
      setTrackingAccess(null);
      setTrackingLogs([]);
      toast.success("Customer tracking link revoked");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not revoke tracking link");
    } finally {
      setTrackingAction(null);
    }
  };

  const handleCopyTrackingLink = (tokenValue: string) => {
    const link = `${window.location.origin}/track/${encodeURIComponent(tokenValue)}`;
    navigator.clipboard.writeText(link).then(() => {
      toast.success("Tracking link copied to clipboard");
    });
  };

  const canSendWhatsApp = React.useCallback(() => {
    if (!customer) return false;
    const config = whatsappService.getConfig();
    if (!config || !(config as { enabled?: boolean }).enabled) return false;
    if (!customer.phone) return false;
    const prefs = whatsappService.getCustomerPreferences(customer.id);
    if (!prefs?.whatsappOptIn) return false;
    if (prefs.orderConfirmation === false) return false;
    return true;
  }, [customer]);

  const sendTrackingLinkWhatsApp = React.useCallback(async () => {
    if (!order || !customer || !trackingAccess) return;
    try {
      whatsappService.sendTemplateMessage(
        "order_confirmation",
        customer.id,
        customer.phone,
        whatsappService.buildOrderConfirmationVariables({
          orderNumber: order.orderNumber,
          garmentType: order.garmentType,
          expectedDelivery: order.expectedDelivery,
          customerName: customer.fullName,
        }),
        { orderId: order.id }
      );
      toast.success("Order confirmation sent via WhatsApp");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not send WhatsApp message");
    }
  }, [order, customer, trackingAccess]);

  const load = React.useCallback(async () => {
    const current = await orderService.get(orderId);
    setOrder(current ?? null);
    if (current) {
      const [customerData, summaryData] = await Promise.all([
        customerService.get(current.customerId),
        paymentService.getSummary(orderId),
      ]);
      setCustomer(customerData ?? null);
      setSummary(summaryData);
      if (current.measurementId) {
        setMeasurement((await measurementService.get(current.measurementId)) ?? null);
      }
      setRescheduleDate(current.expectedDelivery.slice(0, 10));
    }
    await loadTrackingAccess();
    setLoading(false);
  }, [orderId, loadTrackingAccess]);

  React.useEffect(() => {
    load();
  }, [load]);

  const handleAdvanceStatus = async () => {
    if (!order) return;
    const next = NEXT_STATUS[order.status];
    if (!next) return;
    setWorking(true);
    try {
      const updated = await orderService.updateStatus(order.id, next.status);
      if (updated) setOrder(updated);
      toast.success(`Order moved to ${getOrderStatusConfig(next.status).label}`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not update order status");
    } finally {
      setWorking(false);
    }
  };

  const handleReschedule = async () => {
    if (!order) return;
    setWorking(true);
    try {
      const updated = await orderService.reschedule(order.id, rescheduleDate);
      if (updated) setOrder(updated);
      const delivery = await deliveryService.getByOrder(order.id);
      if (delivery) {
        await deliveryService.reschedule(delivery.id, rescheduleDate);
      }
      toast.success("Delivery date rescheduled");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not reschedule the delivery");
    } finally {
      setWorking(false);
    }
  };

  const handleConfirmDelivery = async () => {
    if (!order) return;
    setWorking(true);
    try {
      await deliveryService.markOrderDelivered(order.id);
      await load();
      toast.success("Delivery confirmed. Order marked delivered.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not confirm the delivery");
    } finally {
      setWorking(false);
    }
  };

  if (loading) {
    return (
      <DashboardShell>
        <div className="flex flex-col items-center justify-center h-64">
          <div className="animate-pulse rounded-full h-10 w-10 bg-bg-secondary mb-2" />
          <p className="text-sm text-muted-text">Loading tracking details...</p>
        </div>
      </DashboardShell>
    );
  }

  if (!order) {
    return (
      <DashboardShell>
        <EmptyState
          icon={<AlertCircle className="h-8 w-8" />}
          title="Tracking Record Not Found"
          description="This order does not exist or may have been removed."
          action={
            <Button variant="outline" onClick={() => router.push("/tracking")} className="mt-4">
              Back to Tracking
            </Button>
          }
        />
      </DashboardShell>
    );
  }

  const statusConfig = getOrderStatusConfig(order.status);
  const paymentBadge = getPaymentStatusBadge(order.paymentStatus);
  const progress = PROGRESS[order.status] ?? 0;
  const currentStep = reachedIndex(order.status);
  const overdue = order.status !== "delivered" && order.status !== "cancelled" && isOverdue(order.expectedDelivery);
  const daysRemaining = getDaysRemaining(order.expectedDelivery);
  const next = NEXT_STATUS[order.status];

  return (
    <DashboardShell>
      <div className="mb-6">
        <Button variant="outline" size="sm" onClick={() => router.push("/tracking")} className="mb-4">
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Tracking
        </Button>
        <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold text-foreground">{order.orderNumber}</h1>
              <Badge variant={statusConfig.variant as any}>{statusConfig.label}</Badge>
              <Badge variant={paymentBadge.variant as any}>{paymentBadge.label}</Badge>
            </div>
            <p className="text-secondary-text text-sm mt-1">
              {customer?.fullName || "Unknown customer"} Â· {order.garmentType}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href={`/orders/${order.id}`}>
              <Button variant="outline" size="sm">Open Order</Button>
            </Link>
            {order.status !== "delivered" && order.status !== "cancelled" && (
              <Button
                variant="gold"
                size="sm"
                onClick={handleConfirmDelivery}
                disabled={working}
              >
                <CheckCircle2 className="h-4 w-4 mr-2" />
                Confirm Delivery
              </Button>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Card className="border-input-border shadow-sm">
            <CardHeader>
              <CardTitle>Production Progress</CardTitle>
              <CardDescription>Status changes are recorded against this order</CardDescription>
            </CardHeader>
            <CardContent className="p-6">
              <div className="w-full bg-bg-secondary rounded-full h-2 mb-6">
                <div
                  className={cn(
                    "h-2 rounded-full transition-all duration-500",
                    order.status === "cancelled" ? "bg-danger-10" : "bg-accent-gold-hover"
                  )}
                  style={{ width: `${progress}%` }}
                />
              </div>

              <ol className="relative border-l border-input-border ml-3 space-y-6">
                {TIMELINE.map((step, index) => {
                  const done = order.status === "cancelled" ? false : index <= currentStep;
                  const isCurrent = index === currentStep && order.status !== "cancelled";
                  return (
                    <li key={step.key} className="ml-6">
                      <span
                        className={cn(
                          "absolute -left-[9px] flex h-4 w-4 items-center justify-center rounded-full border-2 bg-bg-card",
                          done ? "border-accent-gold-hover bg-accent-gold-hover" : "border-input-border"
                        )}
                      >
                        {done && <span className="h-1.5 w-1.5 rounded-full bg-bg-card" />}
                      </span>
                      <div className={cn("font-medium", done ? "text-foreground" : "text-muted-text")}>
                        {step.label}
                        {isCurrent && (
                          <span className="ml-2 text-xs rounded-full bg-accent-gold/10 px-2 py-0.5 text-secondary-text">
                            Current
                          </span>
                        )}
                      </div>
                      <div className="text-sm text-muted-text">{step.description}</div>
                      {step.key === "delivered" && order.actualDelivery && (
                        <div className="text-xs text-success-500 mt-1">
                          Delivered {formatDate(order.actualDelivery)}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ol>

              {order.status === "cancelled" && (
                <div className="mt-4 flex items-start gap-2 rounded-lg border border-danger-10 bg-danger-10 p-3 text-sm text-danger-500">
                  <AlertCircle className="h-4 w-4 mt-0.5" />
                  This order was cancelled. Production and delivery actions are disabled.
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="border-input-border shadow-sm">
            <CardHeader>
              <CardTitle>Update Progress</CardTitle>
              <CardDescription>Move the order to the next production stage</CardDescription>
            </CardHeader>
            <CardContent className="p-6 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-lg border border-input-border p-3">
                  <div className="text-xs font-semibold uppercase tracking-wider text-muted-text">Expected Delivery</div>
                  <div className={cn("font-medium mt-1", overdue ? "text-danger-500" : "text-foreground")}>
                    {formatDate(order.expectedDelivery)}
                  </div>
                  <div className="text-xs text-muted-text mt-1">
                    {order.status === "delivered"
                      ? "Delivered"
                      : overdue
                        ? `${Math.abs(daysRemaining)} day(s) overdue`
                        : daysRemaining === 0
                          ? "Due today"
                          : `In ${daysRemaining} day(s)`}
                  </div>
                </div>
                <div className="rounded-lg border border-input-border p-3">
                  <div className="text-xs font-semibold uppercase tracking-wider text-muted-text">Balance</div>
                  <div className="font-medium text-foreground mt-1">
                    {formatCurrency(summary?.outstanding ?? order.outstanding)}
                  </div>
                  <div className="text-xs text-muted-text mt-1">
                    Paid {formatCurrency(summary?.totalPaid ?? order.totalPaid)} of {formatCurrency(order.totalAmount)}
                  </div>
                </div>
              </div>

              {next && (
                <Button variant="navy" onClick={handleAdvanceStatus} disabled={working} className="w-full md:w-auto">
                  <ArrowRight className="h-4 w-4 mr-2" />
                  {next.label}
                </Button>
              )}

              {order.status === "ready" && (
                <div className="flex items-start gap-2 rounded-lg border border-accent-gold/30 bg-accent-gold/10 p-3 text-sm text-button-text">
                  <Truck className="h-4 w-4 mt-0.5" />
                  This order is ready. Schedule a delivery date or confirm delivery using the button above.
                </div>
              )}

              {order.status !== "delivered" && order.status !== "cancelled" && (
                <div className="pt-4 border-t border-input-border">
                  <div className="text-sm font-medium text-accent-gold mb-2 flex items-center gap-2">
                    <Calendar className="h-4 w-4" />
                    Reschedule Delivery
                  </div>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <Input
                      type="date"
                      value={rescheduleDate}
                      onChange={(event) => setRescheduleDate(event.target.value)}
                      className="sm:max-w-xs"
                    />
                    <Button variant="outline" onClick={handleReschedule} disabled={working}>
                      <RefreshCw className="h-4 w-4 mr-2" />
                      Update Date
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="border-input-border shadow-sm">
            <CardHeader>
              <CardTitle>Customer</CardTitle>
            </CardHeader>
            <CardContent className="p-6 space-y-3 text-sm">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-full bg-bg-input text-secondary-text flex items-center justify-center font-medium">
                  {customer?.fullName?.charAt(0) || "?"}
                </div>
                <div>
                  <div className="font-medium text-foreground">{customer?.fullName || "Unknown"}</div>
                  <div className="text-muted-text">{customer?.phone || "No phone"}</div>
                </div>
              </div>
              <Button
                variant="outline"
                className="w-full"
                onClick={() => router.push(`/customers/${order.customerId}`)}
              >
                <User className="h-4 w-4 mr-2" />
                View Customer
              </Button>
            </CardContent>
          </Card>

          <Card className="border-input-border shadow-sm">
            <CardHeader>
              <CardTitle>Measurements</CardTitle>
            </CardHeader>
            <CardContent className="p-6 space-y-2 text-sm">
              {measurement ? (
                <>
                  <div className="flex justify-between">
                    <span className="text-muted-text">Garment</span>
                    <span className="font-medium text-foreground">{measurement.garmentType}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-text">Chest</span>
                    <span className="font-medium text-foreground">
                      {measurement.chest ?? "-"} {measurement.unit}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-text">Waist</span>
                    <span className="font-medium text-foreground">
                      {measurement.waist ?? "-"} {measurement.unit}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-text">Recorded</span>
                    <span className="font-medium text-foreground">{formatDate(measurement.recordedAt)}</span>
                  </div>
                  <Button
                    variant="outline"
                    className="w-full mt-2"
                    onClick={() => router.push(`/measurements/${measurement.id}`)}
                  >
                    <Ruler className="h-4 w-4 mr-2" />
                    Open Measurements
                  </Button>
                </>
              ) : (
                <div className="text-muted-text">No measurement attached to this order.</div>
              )}
            </CardContent>
          </Card>

          <Card className="border-input-border shadow-sm">
            <CardHeader>
              <CardTitle>Payment</CardTitle>
            </CardHeader>
            <CardContent className="p-6 space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-text">Order Total</span>
                <span className="font-medium text-foreground">{formatCurrency(order.totalAmount)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-text">Paid</span>
                <span className="font-medium text-success-500">
                  {formatCurrency(summary?.totalPaid ?? order.totalPaid)}
                </span>
              </div>
              <div className="flex justify-between border-t border-input-border pt-2">
                <span className="text-muted-text">Outstanding</span>
                <span className="font-bold text-foreground">
                  {formatCurrency(summary?.outstanding ?? order.outstanding)}
                </span>
              </div>
              <Button
                variant="outline"
                className="w-full mt-2"
                onClick={() => router.push(`/orders/${order.id}`)}
              >
                <CreditCard className="h-4 w-4 mr-2" />
                Record Payment
              </Button>
            </CardContent>
          </Card>

          {/* Customer Tracking Access */}
          <Card className="border-input-border shadow-sm">
            <CardHeader className="flex items-center justify-between">
              <CardTitle>Customer Tracking Access</CardTitle>
              {trackingAccess ? (
                <>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleCopyTrackingLink(trackingAccess.token)}
                    disabled={trackingAction === "revoke"}
                  >
                    <Copy className="h-3 w-3 mr-1" /> Copy Link
                  </Button>
                  {canSendWhatsApp() && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={sendTrackingLinkWhatsApp}
                      disabled={trackingAction === "revoke"}
                    >
                      <span className="flex items-center gap-1">
                        <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 24 24"><path d="M2.049 9.885a16.86 16.86 0 0 0 5.208 4.702l-1.692 5.124a1.43 1.43 0 0 0 2.044 1.29l5.062-1.794a16.85 16.85 0 0 0 4.702-5.208l-5.123 1.692a1.425 1.425 0 0 0-1.29 2.044l-1.793-5.062a16.86 16.86 0 0 0-4.702 5.208zm6.533-5.486a16.76 16.76 0 0 1 4.701 5.206l1.792 5.06-5.123-1.692a16.85 16.85 0 0 1-4.702 5.208l1.692 5.124a1.43 1.43 0 0 1-2.044-1.29l-1.691-5.123a16.86 16.86 0 0 1-5.206-4.701l5.124-1.691a1.425 1.425 0 0 1 2.043-1.291l1.792 5.061a16.86 16.86 0 0 1 4.702 5.206zm-1.294 13.547a1.426 1.426 0 0 1-2.043-1.29l1.793-5.062a16.86 16.86 0 0 0 4.702-5.208l5.123 1.692a1.43 1.43 0 0 1 2.044-1.29l-1.691-5.123a16.86 16.86 0 0 0-5.206-4.701l5.124-1.691a1.425 1.425 0 0 1 2.043-1.291l1.792 5.061a16.86 16.86 0 0 1 4.702 5.206l-5.123 1.692a1.43 1.43 0 0 1-2.044 1.29l1.692 5.124a16.86 16.86 0 0 1-5.206 4.701l-5.124-1.691a1.425 1.425 0 0 1-2.043 1.291z"/></svg>
                        WhatsApp
                      </span>
                    </Button>
                  )}
                </>
              ) : (
                <Button
                  size="sm"
                  variant="navy"
                  onClick={handleGenerateTrackingAccess}
                  disabled={trackingAction === "generate" || trackingLoading}
                >
                  <Shield className="h-3 w-3 mr-1" /> Generate Tracking Link
                </Button>
              )}
            </CardHeader>
            <CardContent className="p-6 sm:p-8 space-y-4">
              {trackingLoading && (
                <div className="flex flex-col items-center justify-center py-4 text-muted-text text-sm">
                  Loading tracking access...
                </div>
              )}
              {trackingAccess && !trackingLoading && (
                <>
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <LinkIcon className="h-4 w-4 text-accent-gold" />
                      <span className="text-sm font-medium text-secondary-text break-all">
                        {typeof window !== "undefined"
                          ? `${window.location.origin}/track/${trackingAccess.token}`
                          : ""}
                      </span>
                    </div>
                    <Badge
                      variant={trackingAccess.revokedAt ? "destructive" : "default"}
                      className={cn(
                        trackingAccess.revokedAt
                          ? "bg-danger-10 text-danger-500 border-danger-10"
                          : "bg-accent-gold/10 text-accent-gold border-accent-gold/30"
                      )}
                    >
                      {trackingAccess.revokedAt ? "Revoked" : "Active"}
                    </Badge>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-secondary-text">
                    <div>
                      <div className="text-muted-text text-[10px] uppercase font-semibold">Expires</div>
                      <div>{formatDate(trackingAccess.expiresAt)}</div>
                    </div>
                    <div>
                      <div className="text-muted-text text-[10px] uppercase font-semibold">Accesses</div>
                      <div>{trackingAccess.accessCount}</div>
                    </div>
                    <div className="col-span-2">
                      <div className="text-muted-text text-[10px] uppercase font-semibold">Created</div>
                      <div>{formatDate(trackingAccess.createdAt)}</div>
                    </div>
                  </div>
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={handleRevokeTrackingAccess}
                    disabled={trackingAction === "revoke"}
                    className="w-full md:w-auto"
                  >
                    {trackingAction === "revoke" ? "Revoking..." : "Revoke Tracking Access"}
                  </Button>
                </>
              )}
              {!trackingAccess && !trackingLoading && (
                <div className="rounded-lg border border-input-border p-4 bg-bg-input text-center">
                  <p className="text-sm text-muted-text">
                    No customer tracking link has been generated for this order yet.
                  </p>
                  <p className="text-xs text-muted-text mt-1">
                    Generate a secure, revocable tracking link to share with the customer.
                  </p>
                </div>
              )}
              {trackingLogs.length > 0 && (
                <div className="pt-4 border-t border-input-border">
                  <div className="text-xs font-semibold text-muted-text uppercase mb-2">Tracking Activity</div>
                  <div className="space-y-2">
                    {trackingLogs.slice(0, 5).map((log) => (
                      <div key={log.id} className="flex items-start gap-2 text-xs text-secondary-text">
                        <div className="w-2 h-2 rounded-full bg-accent-gold/100 mt-1 flex-shrink-0" />
                        <div>
                          <div className="font-medium text-secondary-text">
                            {log.success ? "Tracking link accessed" : "Access attempt failed"}
                          </div>
                          <div className="text-muted-text">{formatDate(log.accessedAt)}</div>
                        </div>
                      </div>
                    ))}
                    {trackingLogs.length > 5 && (
                      <div className="text-xs text-muted-text mt-2">
                        +{trackingLogs.length - 5} more access event(s)
                      </div>
                    )}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="border-input-border shadow-sm">
            <CardHeader>
              <CardTitle>Notes</CardTitle>
            </CardHeader>
            <CardContent className="p-6 text-sm text-secondary-text">
              {order.notes || "No notes for this order."}
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardShell>
  );
}





