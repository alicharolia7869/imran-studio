"use client";

import * as React from "react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FormField } from "@/components/ui/form";
import { EmptyState } from "@/components/ui/empty-state";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { orderService } from "@/services/order.service";
import { customerService } from "@/services/customer.service";
import { measurementService } from "@/services/measurement.service";
import { paymentService } from "@/services/payment.service";
import { toast } from "sonner";
import { ArrowLeft, ShoppingBag, User, Ruler, CreditCard, AlertCircle, Calendar, Plus } from "lucide-react";
import { formatCurrency, formatDate } from "@/lib/utils";
import type { Customer, Measurement } from "@/types";
import type { OrderStatus, PaymentMethod } from "@/types";

const ORDER_STATUSES: Array<{ value: OrderStatus; label: string }> = [
  { value: "draft", label: "Draft" },
  { value: "confirmed", label: "Confirmed" },
  { value: "in_progress", label: "In Progress" },
  { value: "ready", label: "Ready for Delivery" },
];

const PAYMENT_METHODS: Array<{ value: PaymentMethod; label: string }> = [
  { value: "cash", label: "Cash" },
  { value: "upi", label: "UPI" },
  { value: "card", label: "Card" },
  { value: "bank", label: "Bank Transfer" },
  { value: "online", label: "Online Payment" },
];

function todayKey(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(
    now.getDate()
  ).padStart(2, "0")}`;
}

function dateKeyInDays(days: number): string {
  const now = new Date();
  const target = new Date(now.getFullYear(), now.getMonth(), now.getDate() + days);
  return `${target.getFullYear()}-${String(target.getMonth() + 1).padStart(2, "0")}-${String(
    target.getDate()
  ).padStart(2, "0")}`;
}

export default function NewOrderPage() {
  const router = useRouter();

  const [customers, setCustomers] = React.useState<Customer[]>([]);
  const [measurements, setMeasurements] = React.useState<Measurement[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [submitting, setSubmitting] = React.useState(false);

  const [customerId, setCustomerId] = React.useState("");
  const [garmentType, setGarmentType] = React.useState("");
  const [measurementId, setMeasurementId] = React.useState("");
  const [status, setStatus] = React.useState<OrderStatus>("confirmed");
  const [expectedDelivery, setExpectedDelivery] = React.useState(dateKeyInDays(14));
  const [totalAmount, setTotalAmount] = React.useState("");
  const [advanceAmount, setAdvanceAmount] = React.useState("");
  const [paymentMethod, setPaymentMethod] = React.useState<PaymentMethod>("cash");
  const [paymentDate, setPaymentDate] = React.useState(todayKey());
  const [notes, setNotes] = React.useState("");
  const [formError, setFormError] = React.useState<string | null>(null);

  React.useEffect(() => {
    const load = async () => {
      const [customerList, measurementList] = await Promise.all([
        customerService.list(),
        measurementService.list(),
      ]);
      setCustomers(customerList);
      setMeasurements(measurementList);

      const params = new URLSearchParams(window.location.search);
      const customerParam = params.get("customer");
      if (customerParam && customerList.some((customer) => customer.id === customerParam)) {
        setCustomerId(customerParam);
      }
      setLoading(false);
    };
    load();
  }, []);

  const selectedCustomer = customers.find((customer) => customer.id === customerId);
  const customerMeasurements = measurements.filter(
    (measurement) => measurement.customerId === customerId
  );

  const handleCustomerChange = (value: string) => {
    setCustomerId(value);
    setMeasurementId("");
    const first = measurements.find((measurement) => measurement.customerId === value);
    if (first && !garmentType) setGarmentType(first.garmentType);
  };

  const amountValue = Number(totalAmount || 0);
  const advanceValue = Number(advanceAmount || 0);
  const outstanding = Math.max(0, amountValue - advanceValue);

  const validate = (): string | null => {
    if (!customerId) return "Please select a customer for this order.";
    if (!garmentType.trim()) return "Garment type is required.";
    if (!expectedDelivery) return "Expected delivery date is required.";
    if (Number.isNaN(new Date(expectedDelivery).getTime())) return "Enter a valid expected delivery date.";
    if (Number.isNaN(amountValue) || amountValue < 0) return "Order amount must be zero or more.";
    if (Number.isNaN(advanceValue) || advanceValue < 0) return "Advance payment cannot be negative.";
    if (advanceValue > amountValue) return "Advance payment cannot be greater than the order amount.";
    if (advanceValue > 0 && !paymentDate) return "Payment date is required when recording an advance.";
    return null;
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const error = validate();
    setFormError(error);
    if (error) return;

    setSubmitting(true);
    try {
      const order = await orderService.create({
        customerId,
        garmentType: garmentType.trim(),
        measurementId: measurementId || undefined,
        status,
        expectedDelivery,
        totalAmount: amountValue,
        depositAmount: advanceValue,
        notes: notes.trim() || undefined,
      });

      if (advanceValue > 0) {
        await paymentService.create({
          orderId: order.id,
          amount: advanceValue,
          method: paymentMethod,
          paymentType: "advance",
          paidAt: paymentDate,
          notes: "Advance recorded while creating the order",
        });
      }

      toast.success(
        advanceValue > 0 ? "Order created and advance payment recorded" : "Order created successfully"
      );
      router.push(`/orders/${order.id}`);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to create order";
      setFormError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <DashboardShell>
        <div className="flex flex-col items-center justify-center h-64">
          <div className="animate-pulse rounded-full h-10 w-10 bg-bg-secondary mb-2" />
          <p className="text-sm text-muted-text">Loading order form...</p>
        </div>
      </DashboardShell>
    );
  }

  return (
    <DashboardShell>
      <div className="mb-6">
        <Button variant="outline" size="sm" onClick={() => router.push("/orders")} className="mb-4">
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Orders
        </Button>
        <h1 className="text-2xl font-bold text-foreground">Create New Order</h1>
        <p className="text-secondary-text text-sm">
          Link a customer, optionally attach a measurement record, and record an advance payment.
        </p>
      </div>

      {customers.length === 0 ? (
        <EmptyState
          icon={<User className="h-8 w-8" />}
          title="No Customers Yet"
          description="Add a customer before creating the first order."
          action={
            <Link href="/customers">
              <Button variant="navy" className="mt-4">Go to Customers</Button>
            </Link>
          }
        />
      ) : (
        <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <Card className="border-input-border shadow-sm">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <ShoppingBag className="h-5 w-5 text-secondary-text" />
                  Order Details
                </CardTitle>
                <CardDescription>Customer, garment and delivery information</CardDescription>
              </CardHeader>
              <CardContent className="p-6 space-y-4">
                <FormField name="customerId" label="Customer" required>
                  <Select value={customerId} onValueChange={handleCustomerChange}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select a customer" />
                    </SelectTrigger>
                    <SelectContent>
                      {customers.map((customer) => (
                        <SelectItem key={customer.id} value={customer.id}>
                          {customer.fullName} Â· {customer.phone}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FormField>

                {selectedCustomer && (
                  <div className="rounded-lg border border-input-border bg-accent-gold/10 p-3 text-sm text-secondary-text">
                    <div className="font-medium">{selectedCustomer.fullName}</div>
                    <div className="text-secondary-text">
                      {selectedCustomer.phone}
                      {selectedCustomer.city ? ` Â· ${selectedCustomer.city}` : ""}
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField name="garmentType" label="Garment Type" required>
                    <Input
                      value={garmentType}
                      onChange={(event) => setGarmentType(event.target.value)}
                      placeholder="e.g. Men's Suit"
                    />
                  </FormField>
                  <FormField name="measurementId" label="Measurement Record">
                    <Select
                      value={measurementId || "none"}
                      onValueChange={(value) => setMeasurementId(value === "none" ? "" : value)}
                      disabled={!customerId}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="No measurement attached" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">No measurement attached</SelectItem>
                        {customerMeasurements.map((measurement) => (
                          <SelectItem key={measurement.id} value={measurement.id}>
                            {measurement.garmentType} Â· {formatDate(measurement.recordedAt)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {customerId && customerMeasurements.length === 0 && (
                      <p className="text-xs text-muted-text mt-1">
                        This customer has no measurements yet. The order can still be created.
                      </p>
                    )}
                  </FormField>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <FormField name="status" label="Initial Status">
                    <Select value={status} onValueChange={(value) => setStatus(value as OrderStatus)}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {ORDER_STATUSES.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </FormField>
                  <FormField name="expectedDelivery" label="Expected Delivery" required>
                    <Input
                      type="date"
                      value={expectedDelivery}
                      onChange={(event) => setExpectedDelivery(event.target.value)}
                    />
                  </FormField>
                  <FormField name="totalAmount" label="Order Amount (â‚¹)" required>
                    <Input
                      type="number"
                      min="0"
                      step="1"
                      value={totalAmount}
                      onChange={(event) => setTotalAmount(event.target.value)}
                      placeholder="0"
                    />
                  </FormField>
                </div>

                <FormField name="notes" label="Notes">
                  <textarea
                    value={notes}
                    onChange={(event) => setNotes(event.target.value)}
                    placeholder="Fabric choice, fitting instructions..."
                    className="h-24 w-full resize-none rounded-md border border-input-border bg-bg-card px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold"
                  />
                </FormField>
              </CardContent>
            </Card>

            <Card className="border-input-border shadow-sm">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CreditCard className="h-5 w-5 text-secondary-text" />
                  Advance Payment (Optional)
                </CardTitle>
                <CardDescription>
                  The advance is stored as a payment record and updates the order balance automatically.
                </CardDescription>
              </CardHeader>
              <CardContent className="p-6 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <FormField name="advanceAmount" label="Advance Amount (â‚¹)">
                    <Input
                      type="number"
                      min="0"
                      step="1"
                      value={advanceAmount}
                      onChange={(event) => setAdvanceAmount(event.target.value)}
                      placeholder="0"
                    />
                  </FormField>
                  <FormField name="paymentMethod" label="Payment Method">
                    <Select
                      value={paymentMethod}
                      onValueChange={(value) => setPaymentMethod(value as PaymentMethod)}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {PAYMENT_METHODS.map((method) => (
                          <SelectItem key={method.value} value={method.value}>
                            {method.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </FormField>
                  <FormField name="paymentDate" label="Payment Date">
                    <Input
                      type="date"
                      value={paymentDate}
                      onChange={(event) => setPaymentDate(event.target.value)}
                    />
                  </FormField>
                </div>
              </CardContent>
            </Card>
          </div>

          <div>
            <Card className="border-input-border/60 shadow-sm bg-gradient-to-b from-accent-gold/10/60 to-bg-card sticky top-4">
              <CardHeader>
                <CardTitle>Order Summary</CardTitle>
                <CardDescription>Estimated totals before saving</CardDescription>
              </CardHeader>
              <CardContent className="p-6 space-y-4">
                <div className="flex justify-between text-sm">
                  <span className="text-secondary-text">Customer</span>
                  <span className="font-medium text-foreground">
                    {selectedCustomer?.fullName || "Not selected"}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-secondary-text">Expected Delivery</span>
                  <span className="font-medium text-foreground">
                    {expectedDelivery ? formatDate(expectedDelivery) : "Not set"}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-secondary-text">Order Amount</span>
                  <span className="font-medium text-foreground">{formatCurrency(amountValue || 0)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-secondary-text">Advance</span>
                  <span className="font-medium text-success-500">{formatCurrency(advanceValue || 0)}</span>
                </div>
                <div className="flex justify-between border-t border-input-border pt-3">
                  <span className="text-sm font-medium text-secondary-text">Balance After Advance</span>
                  <span className="text-lg font-bold text-foreground">{formatCurrency(outstanding)}</span>
                </div>

                {formError && (
                  <div className="flex items-start gap-2 rounded-lg border border-danger-10 bg-danger-10 p-3 text-sm text-danger-500">
                    <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
                    <span>{formError}</span>
                  </div>
                )}

                <Button type="submit" variant="navy" className="w-full" disabled={submitting}>
                  <Plus className="h-4 w-4 mr-2" />
                  {submitting ? "Creating order..." : "Create Order"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="w-full"
                  onClick={() => router.push("/orders")}
                  disabled={submitting}
                >
                  Cancel
                </Button>
                <p className="flex items-center gap-1.5 text-xs text-muted-text">
                  <Calendar className="h-3 w-3" />
                  Delivery dates do not mark an order delivered automatically.
                </p>
                <p className="flex items-center gap-1.5 text-xs text-muted-text">
                  <Ruler className="h-3 w-3" />
                  Attach a measurement to keep production notes together.
                </p>
              </CardContent>
            </Card>
          </div>
        </form>
      )}
    </DashboardShell>
  );
}



