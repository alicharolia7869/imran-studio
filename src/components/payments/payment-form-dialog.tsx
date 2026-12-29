"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogClose,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectItem, SelectTrigger, SelectContent, SelectValue } from "@/components/ui/select";
import { FormField } from "@/components/ui/form";
import { CreditCard, Ruler, Clock, FileText, Plus } from "lucide-react";
import { toast } from "sonner";
import { paymentService } from "@/services/payment.service";
import { customerService } from "@/services/customer.service";
import { orderService } from "@/services/order.service";
import { cn } from "@/lib/utils";
import type { PaymentMethod, PaymentType } from "@/types/payment";

const paymentFormSchema = z.object({
  orderId: z.string().min(1, "Order is required"),
  amount: z.coerce.number().min(1, "Amount must be greater than zero"),
  method: z.string().min(1, "Payment method is required"),
  paymentType: z.string().min(1, "Payment type is required"),
  paidAt: z.string().min(1, "Payment date is required"),
  transactionReference: z.string().optional(),
  notes: z.string().optional(),
});

type PaymentFormValues = z.infer<typeof paymentFormSchema>;

interface PaymentFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  presetOrderId?: string;
  onSuccess: () => void;
}

export function PaymentFormDialog({
  open,
  onOpenChange,
  presetOrderId,
  onSuccess,
}: PaymentFormDialogProps) {
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [orders, setOrders] = React.useState<Array<{
    id: string;
    orderNumber: string;
    customerName: string;
    totalAmount: number;
    outstanding: number;
    paymentStatus: string;
  }>>([]);

  const [selectedOrder, setSelectedOrder] = React.useState<{
    id: string;
    orderNumber: string;
    customerName: string;
    totalAmount: number;
    outstanding: number;
    paymentStatus: string;
  } | null>(null);

  React.useEffect(() => {
    const loadOrders = async () => {
      const orderList = await orderService.list();
      setOrders(orderList.map((o) => ({
        id: o.id,
        orderNumber: o.orderNumber,
        customerName: o.customerId, // Will be resolved below
        totalAmount: o.totalAmount,
        outstanding: o.outstanding,
        paymentStatus: o.paymentStatus,
      })));
      // Resolve customer names
      const customers = await customerService.list();
      const orderListWithNames = orderList.map((o) => {
        const c = customers.find((cu) => cu.id === o.customerId);
        return {
          id: o.id,
          orderNumber: o.orderNumber,
          customerName: c?.fullName || "Unknown",
          totalAmount: o.totalAmount,
          outstanding: o.outstanding,
          paymentStatus: o.paymentStatus,
        };
      });
      setOrders(orderListWithNames);
      if (presetOrderId) {
        const found = orderListWithNames.find((o) => o.id === presetOrderId);
        if (found) {
          setSelectedOrder(found);
        }
      }
    };
    loadOrders();
  }, [presetOrderId]);

  const form = useForm<PaymentFormValues>({
    resolver: zodResolver(paymentFormSchema) as any,
    defaultValues: {
      orderId: presetOrderId ?? "",
      amount: 0,
      method: "cash",
      paymentType: "advance",
      paidAt: new Date().toISOString().split("T")[0],
      transactionReference: "",
      notes: "",
    },
  });

  const onSubmit = async (data: PaymentFormValues) => {
    setIsSubmitting(true);
    try {
      await paymentService.create({
        orderId: data.orderId,
        amount: data.amount,
        method: data.method as PaymentMethod,
        paymentType: data.paymentType as PaymentType,
        paidAt: data.paidAt,
        transactionReference: data.transactionReference || undefined,
        notes: data.notes || undefined,
      });
      toast.success("Payment recorded successfully");
      onSuccess();
      onOpenChange(false);
      form.reset();
    } catch (error: any) {
      toast.error(error.message || "Failed to record payment. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const PAYMENT_METHODS: Array<{ value: PaymentMethod; label: string }> = [
    { value: "cash", label: "Cash" },
    { value: "upi", label: "UPI" },
    { value: "card", label: "Card" },
    { value: "bank", label: "Bank Transfer" },
    { value: "online", label: "Online Payment" },
  ];

  const PAYMENT_TYPES: Array<{ value: PaymentType; label: string }> = [
    { value: "advance", label: "Advance / Booking" },
    { value: "partial", label: "Partial Payment" },
    { value: "final", label: "Final Payment" },
    { value: "refund", label: "Refund" },
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogClose />
        <DialogHeader>
          <DialogTitle>Record New Payment</DialogTitle>
          <DialogDescription>
            Record a customer payment against an order
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={form.handleSubmit(onSubmit) as any} className="space-y-4 max-h-[85vh] overflow-y-auto">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormField
              name="orderId"
              label="Select Order"
              required
              error={form.formState.errors.orderId?.message}
            >
              <Select
                onValueChange={(val) => {
                  form.setValue("orderId", val);
                  const found = orders.find((o) => o.id === val);
                  setSelectedOrder(found || null);
                }}
                defaultValue={presetOrderId}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select an order..." />
                </SelectTrigger>
                <SelectContent>
                  {orders.map((o) => (
                    <SelectItem key={o.id} value={o.id}>
                      {o.orderNumber} - {o.customerName} (Outstanding: â‚¹{o.outstanding})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>
            <FormField
              name="paymentType"
              label="Payment Type"
              required
              error={form.formState.errors.paymentType?.message}
            >
              <Select
                onValueChange={(val) => form.setValue("paymentType", val)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select payment type..." />
                </SelectTrigger>
                <SelectContent>
                  {PAYMENT_TYPES.map((t) => (
                    <SelectItem key={t.value} value={t.value}>
                      {t.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>
          </div>

          {selectedOrder && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField label="Order Number" name="orderNumber" required>
                <Input
                  value={selectedOrder.orderNumber}
                  readOnly
                  className="bg-bg-input"
                />
              </FormField>
              <FormField label="Customer" name="customer" required>
                <Input
                  value={selectedOrder.customerName}
                  readOnly
                  className="bg-bg-input"
                />
              </FormField>
              <FormField label="Total Order Amount" name="totalAmount" required>
                <Input
                  type="number"
                  value={selectedOrder.totalAmount}
                  readOnly
                  className="bg-bg-input"
                />
              </FormField>
              <FormField label="Previously Paid Amount" name="previouslyPaid" required>
                <Input
                  type="number"
                  value={Math.max(0, selectedOrder.totalAmount - selectedOrder.outstanding)}
                  readOnly
                  className="bg-bg-input"
                />
              </FormField>
              <FormField label="Outstanding Balance" name="outstandingBalance" required>
                <Input
                  type="number"
                  value={selectedOrder.outstanding}
                  readOnly
                  className="bg-bg-input"
                />
              </FormField>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormField
              name="amount"
              label="Payment Amount (â‚¹)"
              required
              error={form.formState.errors.amount?.message}
            >
              <Input
                type="number"
                step="0.01"
                min="0"
                placeholder="0.00"
                {...form.register("amount")}
              />
            </FormField>
            <FormField
              name="method"
              label="Payment Method"
              required
              error={form.formState.errors.method?.message}
            >
              <Select
                onValueChange={(val) => form.setValue("method", val)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select method..." />
                </SelectTrigger>
                <SelectContent>
                  {PAYMENT_METHODS.map((m) => (
                    <SelectItem key={m.value} value={m.value}>
                      {m.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormField
              name="paidAt"
              label="Payment Date"
              required
              error={form.formState.errors.paidAt?.message}
            >
              <Input type="date" {...form.register("paidAt")} />
            </FormField>
            <FormField name="transactionReference" label="Transaction Reference (Optional)">
              <Input
                placeholder="e.g. UPI ref, transaction ID..."
                {...form.register("transactionReference")}
              />
            </FormField>
          </div>

          <FormField name="notes" label="Payment Notes (Optional)">
            <textarea
              {...form.register("notes")}
              placeholder="Any additional notes about this payment..."
              className="h-24 resize-none w-full rounded-md border border-input-border bg-bg-card px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold disabled:cursor-not-allowed disabled:opacity-50 disabled:bg-bg-input"
            />
          </FormField>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
              className="w-fit"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="navy"
              disabled={isSubmitting || !selectedOrder}
              className="w-fit"
            >
              {isSubmitting ? (
                <>
                  <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-button-text" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Recording...
                </>
              ) : "Record Payment"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}


