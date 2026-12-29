"use client";

import * as React from "react";
import { CreditCard, Phone, Calendar, FileText, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatCurrency, formatDate } from "@/lib/utils";
import { paymentService } from "@/services/payment.service";
import type { Payment } from "@/types";

interface PaymentReceiptProps {
  payment: Payment;
  onPrint: () => void;
  onClose: () => void;
}

export function PaymentReceipt({ payment, onPrint, onClose }: PaymentReceiptProps) {
  const [paymentSummary, setPaymentSummary] = React.useState<{
    totalPaid: number;
    outstanding: number;
  } | null>(null);

  React.useEffect(() => {
    const loadSummary = async () => {
      const summary = await paymentService.getSummary(payment.orderId);
      if (summary) {
        setPaymentSummary({
          totalPaid: summary.totalPaid,
          outstanding: summary.outstanding,
        });
      }
    };
    loadSummary();
  }, [payment.orderId]);

  const handlePrint = () => {
    window.print();
  };

  const previouslyPaid = paymentSummary ? paymentSummary.totalPaid - payment.amount : 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="bg-bg-card rounded-xl shadow-2xl w-full max-w-md p-6 max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-6">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-lg bg-accent-gold flex items-center justify-center text-button-text font-bold">
              IS
            </div>
            <div>
              <div className="text-lg font-bold text-foreground">Imran Studio</div>
              <div className="text-sm text-accent-gold">Premium Custom Tailoring</div>
            </div>
          </div>
          <Button variant="outline" size="sm" onClick={onClose}>
            <FileText className="h-4 w-4 mr-2" />
            Close
          </Button>
        </div>

        <div className="text-center mb-6">
          <div className="text-sm font-semibold text-secondary-text uppercase tracking-wider">Payment Receipt</div>
          <div className="text-lg font-bold text-foreground mt-1">Receipt #{payment.receiptNumber}</div>
        </div>

        <div className="grid grid-cols-2 gap-4 mb-6">
          <div className="p-4 bg-accent-gold/10 rounded-lg border border-input-border">
            <div className="text-xs font-semibold text-secondary-text uppercase tracking-wider mb-1">Customer</div>
            <div className="text-lg font-bold text-foreground">{payment.customerName}</div>
            <div className="text-sm text-secondary-text">{payment.customerPhone || "N/A"}</div>
          </div>
          <div className="p-4 bg-accent-gold/10 rounded-lg border border-accent-gold/30">
            <div className="text-xs font-semibold text-accent-gold uppercase tracking-wider mb-1">Order</div>
            <div className="text-lg font-bold text-foreground">{payment.orderNumber}</div>
            <div className="text-sm text-secondary-text">{payment.paymentType}</div>
          </div>
        </div>

        <div className="space-y-3 mb-6">
          <div className="flex justify-between items-center p-3 bg-bg-input rounded-lg border border-input-border">
            <div className="text-sm text-secondary-text">Payment Date</div>
            <div className="text-sm font-medium text-secondary-text">{formatDate(payment.paidAt)}</div>
          </div>
          <div className="flex justify-between items-center p-3 bg-bg-input rounded-lg border border-input-border">
            <div className="text-sm text-secondary-text">Payment Method</div>
            <div className="text-sm font-medium text-secondary-text capitalize">{payment.method}</div>
          </div>
          <div className="flex justify-between items-center p-3 bg-bg-input rounded-lg border border-input-border">
            <div className="text-sm text-secondary-text">Amount Received</div>
            <div className="text-lg font-bold text-foreground">{formatCurrency(payment.amount)}</div>
          </div>
          {payment.transactionReference && (
            <div className="flex justify-between items-center p-3 bg-bg-input rounded-lg border border-input-border">
              <div className="text-sm text-secondary-text">Transaction Reference</div>
              <div className="text-sm font-medium text-secondary-text">{payment.transactionReference}</div>
            </div>
          )}
          {payment.notes && (
            <div className="flex justify-between items-center p-3 bg-bg-input rounded-lg border border-input-border">
              <div className="text-sm text-secondary-text">Notes</div>
              <div className="text-sm text-secondary-text">{payment.notes}</div>
            </div>
          )}
        </div>

        {paymentSummary && (
          <div className="space-y-3 mb-6 p-4 bg-accent-gold/10 rounded-lg border border-input-border">
            <div className="text-xs font-semibold text-secondary-text uppercase tracking-wider mb-3">Payment Summary</div>
            <div className="flex justify-between items-center text-sm">
              <span className="text-secondary-text">Total Order Amount</span>
              <span className="font-medium text-foreground">{formatCurrency(paymentSummary.totalPaid + paymentSummary.outstanding)}</span>
            </div>
            <div className="flex justify-between items-center text-sm">
              <span className="text-secondary-text">Previously Paid</span>
              <span className="font-medium text-secondary-text">{formatCurrency(previouslyPaid)}</span>
            </div>
            <div className="flex justify-between items-center text-sm">
              <span className="text-secondary-text">Current Payment</span>
              <span className="font-medium text-foreground">{formatCurrency(payment.amount)}</span>
            </div>
            <div className="flex justify-between items-center text-sm border-t border-input-border pt-2">
              <span className="text-secondary-text">Total Paid</span>
              <span className="font-bold text-foreground">{formatCurrency(paymentSummary.totalPaid)}</span>
            </div>
            <div className="flex justify-between items-center text-sm text-success-500 font-medium">
              <span>Remaining Balance</span>
              <span>{formatCurrency(paymentSummary.outstanding)}</span>
            </div>
          </div>
        )}

        <div className="pt-4 border-t border-input-border flex justify-between text-xs text-muted-text">
          <span>Imran Studio - Premium Custom Tailoring</span>
          <span>Generated on {new Date().toLocaleDateString()}</span>
        </div>

        <div className="mt-6 flex gap-2">
          <Button
            variant="outline"
            onClick={handlePrint}
            className="flex-1 flex items-center justify-center gap-2"
          >
            <Printer className="h-4 w-4" />
            Print Receipt
          </Button>
          <Button variant="navy" onClick={onClose} className="flex-1 flex items-center justify-center gap-2">
            Done
          </Button>
        </div>
      </div>
    </div>
  );
}

