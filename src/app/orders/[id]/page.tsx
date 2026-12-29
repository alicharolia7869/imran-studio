"use client";

import { DashboardShell } from "@/components/layout/dashboard-shell";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { EmptyState } from "@/components/ui/empty-state";
import Link from "next/link";
import { useRouter, useParams } from "next/navigation";
import { orderService } from "@/services/order.service";
import { paymentService } from "@/services/payment.service";
import { customerService } from "@/services/customer.service";
import { deliveryService } from "@/services/delivery.service";
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  CreditCard,
  Calendar,
  User,
  Package,
  Clock,
  CheckCircle2,
  AlertCircle,
  Plus,
  FileText,
  RefreshCw,
  Truck,
  ArrowRight,
  Ban,
} from "lucide-react";
import { formatCurrency, formatDate, getOrderStatusConfig, getPaymentStatusBadge } from "@/lib/utils";
import { toast } from "sonner";
import { PaymentFormDialog } from "@/components/payments/payment-form-dialog";
import { PaymentReceipt } from "@/components/payments/payment-receipt";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";

interface OrderDetailPageProps {
  params: { id: string };
}

export default function OrderDetailPage({ params }: OrderDetailPageProps) {
  const router = useRouter();
  const { id: orderId } = params;
  const [order, setOrder] = useState<any>(null);
  const [customer, setCustomer] = useState<any>(null);
  const [payments, setPayments] = useState<any[]>([]);
  const [paymentSummary, setPaymentSummary] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [addPaymentOpen, setAddPaymentOpen] = useState(false);
  const [receiptPayment, setReceiptPayment] = useState<any>(null);
  const [statusWorking, setStatusWorking] = useState(false);
  const [rescheduleOpen, setRescheduleOpen] = useState(false);
  const [rescheduleDate, setRescheduleDate] = useState("");
  const [deliverOpen, setDeliverOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [editFields, setEditFields] = useState({
    garmentType: "",
    totalAmount: "0",
    expectedDelivery: "",
    notes: "",
  });

  const reloadOrder = async () => {
    const [o, p, ps] = await Promise.all([
      orderService.get(orderId),
      paymentService.listByOrder(orderId),
      paymentService.getSummary(orderId),
    ]);
    setOrder(o);
    setPayments(p);
    setPaymentSummary(ps);
    if (o) {
      const c = await customerService.get(o.customerId);
      setCustomer(c);
      setRescheduleDate(o.expectedDelivery.slice(0, 10));
      setEditFields({
        garmentType: o.garmentType,
        totalAmount: String(o.totalAmount),
        expectedDelivery: o.expectedDelivery.slice(0, 10),
        notes: o.notes || "",
      });
    }
  };

  useEffect(() => {
    const load = async () => {
      await reloadOrder();
      setLoading(false);
    };
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orderId]);

  const handleAddPayment = () => setAddPaymentOpen(true);

  const handleViewReceipt = (payment: any) => {
    setReceiptPayment(payment);
  };

  const handlePaymentSuccess = async () => {
    setAddPaymentOpen(false);
    const [p, ps, o] = await Promise.all([
      paymentService.listByOrder(orderId),
      paymentService.getSummary(orderId),
      orderService.get(orderId),
    ]);
    setPayments(p);
    setPaymentSummary(ps);
    if (o) setOrder(o);
    toast.success("Payment recorded successfully");
  };

  const handleRefresh = async () => {
    await reloadOrder();
    toast.success("Refreshed");
  };

  const handleAdvanceStatus = async () => {
    if (!order) return;
    const nextStatus =
      order.status === "draft"
        ? "confirmed"
        : order.status === "confirmed"
          ? "in_progress"
          : order.status === "in_progress"
            ? "ready"
            : null;
    if (!nextStatus) return;
    setStatusWorking(true);
    try {
      await orderService.updateStatus(order.id, nextStatus);
      await reloadOrder();
      toast.success(`Order updated to ${getOrderStatusConfig(nextStatus).label}`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not update order status");
    } finally {
      setStatusWorking(false);
    }
  };

  const handleReschedule = async () => {
    setStatusWorking(true);
    try {
      await orderService.reschedule(orderId, rescheduleDate);
      const delivery = await deliveryService.getByOrder(orderId);
      if (delivery) await deliveryService.reschedule(delivery.id, rescheduleDate);
      await reloadOrder();
      setRescheduleOpen(false);
      toast.success("Delivery date updated");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not reschedule the delivery");
    } finally {
      setStatusWorking(false);
    }
  };

  const handleConfirmDelivery = async () => {
    setStatusWorking(true);
    try {
      await deliveryService.markOrderDelivered(orderId);
      await reloadOrder();
      setDeliverOpen(false);
      toast.success("Delivery confirmed. Order marked delivered.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not confirm the delivery");
    } finally {
      setStatusWorking(false);
    }
  };

  const handleCancelOrder = async () => {
    setStatusWorking(true);
    try {
      await orderService.updateStatus(orderId, "cancelled");
      await reloadOrder();
      setCancelOpen(false);
      toast.success("Order cancelled");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not cancel the order");
    } finally {
      setStatusWorking(false);
    }
  };

  const handleSaveEdit = async () => {
    setStatusWorking(true);
    try {
      await orderService.update(orderId, {
        garmentType: editFields.garmentType,
        totalAmount: Number(editFields.totalAmount),
        expectedDelivery: editFields.expectedDelivery,
        notes: editFields.notes,
      });
      await reloadOrder();
      setEditOpen(false);
      toast.success("Order updated");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not update the order");
    } finally {
      setStatusWorking(false);
    }
  };

  if (loading) {
    return (
      <DashboardShell>
        <div className="flex flex-col items-center justify-center h-64">
          <div className="animate-pulse rounded-full h-10 w-10 bg-bg-secondary mb-2"></div>
          <p className="text-sm text-muted-text">Loading order...</p>
        </div>
      </DashboardShell>
    );
  }

  if (!order) {
    return (
      <DashboardShell>
        <EmptyState
          icon={<AlertCircle className="h-8 w-8" />}
          title="Order Not Found"
          description="The order you're looking for doesn't exist."
          action={
            <Button variant="outline" onClick={() => router.push("/orders")}>
              Back to Orders
            </Button>
          }
        />
      </DashboardShell>
    );
  }

  const statusConfig = getOrderStatusConfig(order.status);
  const paymentBadge = getPaymentStatusBadge(order.paymentStatus);
  const totalPaid = paymentSummary?.totalPaid ?? order.totalPaid;
  const outstanding = paymentSummary?.outstanding ?? order.outstanding;
  const advancePaid = payments
    .filter((payment) => payment.paymentType === "advance" && !payment.isRefunded)
    .reduce((sum, payment) => sum + payment.amount, 0);
  const additionalPaid = Math.max(0, totalPaid - advancePaid);
  const nextStatus =
    order.status === "draft"
      ? { status: "confirmed" as const, label: "Confirm Order" }
      : order.status === "confirmed"
        ? { status: "in_progress" as const, label: "Start Stitching" }
        : order.status === "in_progress"
          ? { status: "ready" as const, label: "Mark Ready" }
          : null;
  const isOpenOrder = order.status !== "delivered" && order.status !== "cancelled";

  return (
    <DashboardShell>
      {/* Header */}
      <div className="mb-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center gap-4">
            <Button
              variant="outline"
              size="sm"
              onClick={() => router.push("/orders")}
              className="flex items-center gap-2"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Orders
            </Button>
            <div>
              <h1 className="text-2xl font-bold text-foreground">{order.orderNumber}</h1>
              <p className="text-secondary-text text-sm">
                {order.garmentType} â€¢ Created {formatDate(order.createdAt)}
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            <Button variant="navy" onClick={handleAddPayment} className="flex items-center gap-2" disabled={order.status === "cancelled" || outstanding <= 0}>
              <Plus className="h-4 w-4" />
              Record Payment
            </Button>
            <Button variant="outline" onClick={() => setEditOpen(true)} className="flex items-center gap-2" disabled={order.status === "cancelled"}>
              Edit Order
            </Button>
            <Button variant="outline" onClick={handleRefresh} className="flex items-center gap-2">
              <RefreshCw className="h-4 w-4" />
              Refresh
            </Button>
          </div>
        </div>
      </div>

      {/* Order Info & Payment Summary */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-6">
        {/* Order Details Card */}
        <div className="lg:col-span-2">
          <Card className="border-input-border shadow-sm">
            <CardHeader>
              <CardTitle>Order Details</CardTitle>
              <CardDescription>Order information and status</CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-6 p-6">
              <div>
                <div className="text-xs font-semibold text-muted-text uppercase tracking-wider mb-1">Customer</div>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-bg-input flex items-center justify-center text-secondary-text font-medium">
                    {customer?.fullName?.charAt(0) || "?"}
                  </div>
                  <div>
                    <div className="font-medium text-foreground">{customer?.fullName || "Unknown"}</div>
                    <div className="text-sm text-muted-text">{customer?.phone || "No phone"}</div>
                  </div>
                </div>
              </div>
              <div>
                <div className="text-xs font-semibold text-muted-text uppercase tracking-wider mb-1">Order Status</div>
                <div className="flex items-center gap-2">
                  <Badge variant={statusConfig.variant as any}>
                    {statusConfig.label}
                  </Badge>
                  {order.status === "delivered" && order.actualDelivery && (
                    <span className="text-sm text-success-500">Delivered on {formatDate(order.actualDelivery)}</span>
                  )}
                </div>
              </div>
              <div>
                <div className="text-xs font-semibold text-muted-text uppercase tracking-wider mb-1">Garment Type</div>
                <div className="font-medium text-foreground">{order.garmentType}</div>
              </div>
              <div>
                <div className="text-xs font-semibold text-muted-text uppercase tracking-wider mb-1">Expected Delivery</div>
                <div className="font-medium text-foreground">{formatDate(order.expectedDelivery)}</div>
              </div>
              <div>
                <div className="text-xs font-semibold text-muted-text uppercase tracking-wider mb-1">Payment Status</div>
                <Badge variant={paymentBadge.variant as any}>
                  {paymentBadge.label}
                </Badge>
              </div>
              {order.notes && (
                <div className="md:col-span-2">
                  <div className="text-xs font-semibold text-muted-text uppercase tracking-wider mb-1">Notes</div>
                  <div className="text-sm text-secondary-text">{order.notes}</div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Payment Summary Card */}
        <div>
          <Card className="border-input-border shadow-sm">
            <CardHeader>
              <CardTitle>Payment Summary</CardTitle>
              <CardDescription>Financial overview for this order</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 p-6">
              <div className="flex justify-between items-center p-3 bg-bg-card rounded-lg border border-input-border">
                <div className="text-sm text-secondary-text">Total Order Amount</div>
                <div className="text-lg font-bold text-foreground">{formatCurrency(order.totalAmount)}</div>
              </div>
              <div className="flex justify-between items-center p-3 bg-bg-card rounded-lg border border-input-border">
                <div className="text-sm text-secondary-text">Advance / Deposit</div>
                <div className="text-sm font-medium text-secondary-text">{formatCurrency(advancePaid)}</div>
              </div>
              <div className="flex justify-between items-center p-3 bg-bg-card rounded-lg border border-input-border">
                <div className="text-sm text-secondary-text">Additional Payments</div>
                <div className="text-sm font-medium text-secondary-text">{formatCurrency(additionalPaid)}</div>
              </div>
              <div className="flex justify-between items-center p-3 bg-bg-card rounded-lg border border-input-border border-t-2 border-input-border">
                <div className="text-sm font-medium text-secondary-text">Total Paid</div>
                <div className="text-lg font-bold text-foreground">{formatCurrency(totalPaid)}</div>
              </div>
              <div className="flex justify-between items-center p-3 bg-success-10 rounded-lg border border-success-10">
                <div className="text-sm font-medium text-success-500">Remaining Balance</div>
                <div className="text-lg font-bold text-success-500">{formatCurrency(outstanding)}</div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Payment History */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <Card className="border-input-border shadow-sm">
            <CardHeader>
              <CardTitle>Payment History</CardTitle>
              <CardDescription>All payments recorded for this order</CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              {payments.length > 0 ? (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Receipt #</TableHead>
                        <TableHead className="text-center">Amount</TableHead>
                        <TableHead className="text-center">Method</TableHead>
                        <TableHead className="text-center">Type</TableHead>
                        <TableHead className="text-center">Date</TableHead>
                        <TableHead>Transaction Ref</TableHead>
                        <TableHead className="text-center">Notes</TableHead>
                        <TableHead className="text-center">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {payments.map((p) => (
                        <TableRow key={p.id}>
                          <TableCell className="font-medium text-secondary-text">{p.receiptNumber}</TableCell>
                          <TableCell className="text-center text-sm font-medium text-secondary-text">
                            {formatCurrency(p.amount)}
                          </TableCell>
                          <TableCell className="text-center text-sm">
                            <Badge variant="gold" className="text-[10px] px-2 py-0.5 capitalize">
                              {p.method}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-center text-sm">
                            <Badge
                              variant={({
                                advance: "bg-accent-gold/10 text-accent-gold border-accent-gold/30",
                                partial: "bg-warning-10 text-warning-700 border-warning-10",
                                final: "bg-success-10 text-success-500 border-success-10",
                                refund: "bg-danger-10 text-danger-500 border-danger-10",
                              } as Record<string, string>)[p.paymentType] as any}
                              className="text-[10px] px-2 py-0.5 capitalize"
                            >
                              {p.paymentType}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-center text-sm text-muted-text">
                            {formatDate(p.paidAt)}
                          </TableCell>
                          <TableCell className="text-sm text-muted-text max-w-[150px] truncate">
                            {p.transactionReference || "-"}
                          </TableCell>
                          <TableCell className="text-center text-sm text-muted-text max-w-[100px] truncate">
                            {p.notes || "-"}
                          </TableCell>
                          <TableCell className="text-center">
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-8 px-2"
                              onClick={() => handleViewReceipt(p)}
                            >
                              <FileText className="h-3 w-3" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              ) : (
                <EmptyState
                  icon={<CreditCard className="h-8 w-8" />}
                  title="No Payments"
                  description="No payments have been recorded for this order yet."
                  action={
                    <Button variant="navy" onClick={handleAddPayment} className="mt-4">
                      Record First Payment
                    </Button>
                  }
                />
              )}
            </CardContent>
          </Card>
        </div>

        {/* Quick Actions */}
        <div>
          <Card className="border-input-border shadow-sm">
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
              <CardDescription>Common tasks for this order</CardDescription>
            </CardHeader>
            <CardContent className="p-4 space-y-3">
              <Button
                variant="navy"
                onClick={handleAddPayment}
                className="w-full flex items-center justify-center gap-2"
              >
                <Plus className="h-4 w-4" />
                Record Payment
              </Button>
              <Button
                variant="outline"
                onClick={() => router.push(`/customers/${order.customerId}`)}
                className="w-full flex items-center justify-center gap-2"
              >
                <User className="h-4 w-4" />
                View Customer
              </Button>
              {order.measurementId && (
                <Button
                  variant="outline"
                  onClick={() => router.push(`/measurements/${order.measurementId}`)}
                  className="w-full flex items-center justify-center gap-2"
                >
                  <Package className="h-4 w-4" />
                  View Measurements
                </Button>
              )}
              {isOpenOrder && (
                <Button
                  variant="outline"
                  onClick={() => router.push(`/tracking/${order.id}`)}
                  className="w-full flex items-center justify-center gap-2"
                >
                  <Clock className="h-4 w-4" />
                  Track Progress
                </Button>
              )}
              {nextStatus && (
                <Button
                  variant="navy"
                  onClick={handleAdvanceStatus}
                  disabled={statusWorking}
                  className="w-full flex items-center justify-center gap-2"
                >
                  <ArrowRight className="h-4 w-4" />
                  {nextStatus.label}
                </Button>
              )}
              {isOpenOrder && (
                <Button
                  variant="outline"
                  onClick={() => setRescheduleOpen(true)}
                  className="w-full flex items-center justify-center gap-2"
                >
                  <Calendar className="h-4 w-4" />
                  Reschedule Delivery
                </Button>
              )}
              {isOpenOrder && (
                <Button
                  variant="gold"
                  onClick={() => setDeliverOpen(true)}
                  disabled={statusWorking}
                  className="w-full flex items-center justify-center gap-2"
                >
                  <Truck className="h-4 w-4" />
                  Confirm Delivery
                </Button>
              )}
              {isOpenOrder && (
                <Button
                  variant="outline"
                  onClick={() => setCancelOpen(true)}
                  disabled={statusWorking}
                  className="w-full flex items-center justify-center gap-2 text-danger-500 hover:bg-danger-10 border-danger-10"
                >
                  <Ban className="h-4 w-4" />
                  Cancel Order
                </Button>
              )}
              {order.status === "cancelled" && (
                <div className="flex items-start gap-2 rounded-lg border border-danger-10 bg-danger-10 p-3 text-sm text-danger-500">
                  <AlertCircle className="h-4 w-4 mt-0.5" />
                  This order is cancelled. Payments and delivery actions are disabled.
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Add Payment Dialog */}
      <PaymentFormDialog
        open={addPaymentOpen}
        onOpenChange={setAddPaymentOpen}
        presetOrderId={orderId}
        onSuccess={handlePaymentSuccess}
      />

      {/* Payment Receipt Dialog */}
      {receiptPayment && (
        <PaymentReceipt
          payment={receiptPayment}
          onPrint={() => {
            // Print handled in component
          }}
          onClose={() => setReceiptPayment(null)}
        />
      )}

      <Dialog open={rescheduleOpen} onOpenChange={setRescheduleOpen}>
        <DialogContent>
          <DialogClose />
          <DialogHeader>
            <DialogTitle>Reschedule Delivery</DialogTitle>
            <DialogDescription>Choose a new expected delivery date for {order.orderNumber}.</DialogDescription>
          </DialogHeader>
          <div className="py-2">
            <Input
              type="date"
              value={rescheduleDate}
              onChange={(event) => setRescheduleDate(event.target.value)}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRescheduleOpen(false)} disabled={statusWorking}>
              Cancel
            </Button>
            <Button variant="navy" onClick={handleReschedule} disabled={statusWorking || !rescheduleDate}>
              {statusWorking ? "Saving..." : "Save Date"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent>
          <DialogClose />
          <DialogHeader>
            <DialogTitle>Edit Order</DialogTitle>
            <DialogDescription>Update order details. Payments remain unchanged.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <label className="text-sm font-medium text-secondary-text">Garment Type</label>
              <Input
                value={editFields.garmentType}
                onChange={(event) => setEditFields({ ...editFields, garmentType: event.target.value })}
              />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium text-secondary-text">Order Amount (â‚¹)</label>
                <Input
                  type="number"
                  min="0"
                  value={editFields.totalAmount}
                  onChange={(event) => setEditFields({ ...editFields, totalAmount: event.target.value })}
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-secondary-text">Expected Delivery</label>
                <Input
                  type="date"
                  value={editFields.expectedDelivery}
                  onChange={(event) => setEditFields({ ...editFields, expectedDelivery: event.target.value })}
                />
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-secondary-text">Notes</label>
              <textarea
                value={editFields.notes}
                onChange={(event) => setEditFields({ ...editFields, notes: event.target.value })}
                className="h-24 w-full resize-none rounded-md border border-input-border bg-bg-card px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditOpen(false)} disabled={statusWorking}>
              Cancel
            </Button>
            <Button variant="navy" onClick={handleSaveEdit} disabled={statusWorking}>
              {statusWorking ? "Saving..." : "Save Changes"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmationDialog
        open={deliverOpen}
        onOpenChange={setDeliverOpen}
        title="Confirm Delivery"
        description={`Mark ${order.orderNumber} as delivered to ${customer?.fullName || "the customer"}? This updates the order and delivery record but does not settle any outstanding balance.`}
        confirmLabel={statusWorking ? "Confirming..." : "Confirm Delivery"}
        icon={<CheckCircle2 className="h-5 w-5 text-success-500" />}
        onConfirm={handleConfirmDelivery}
      />

      <ConfirmationDialog
        open={cancelOpen}
        onOpenChange={setCancelOpen}
        title="Cancel Order"
        description={`Cancel ${order.orderNumber}? The order stays in history, no new payments can be added, and any collected advance should be refunded separately.`}
        confirmLabel={statusWorking ? "Cancelling..." : "Cancel Order"}
        variant="destructive"
        icon={<AlertCircle className="h-5 w-5 text-danger-500" />}
        onConfirm={handleCancelOrder}
      />
    </DashboardShell>
  );
}




