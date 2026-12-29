"use client";

import { DashboardShell } from "@/components/layout/dashboard-shell";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Search, Filter, ChevronUp, ChevronDown, CreditCard, Plus, Calendar, FileText, X, DollarSign, AlertCircle, CheckCircle2, Clock } from "lucide-react";
import { formatCurrency, formatDate } from "@/lib/utils";
import { paymentService } from "@/services/payment.service";
import { customerService } from "@/services/customer.service";
import { orderService } from "@/services/order.service";
import { useEffect, useState, useMemo } from "react";
import { PaymentFormDialog } from "@/components/payments/payment-form-dialog";
import { PaymentReceipt } from "@/components/payments/payment-receipt";
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";
import { toast } from "sonner";
import type { Payment, PaymentStats } from "@/types";

const PAGE_SIZE = 10;

interface PaymentMethodOption {
  value: string;
  label: string;
}

const PAYMENT_METHODS: PaymentMethodOption[] = [
  { value: "cash", label: "Cash" },
  { value: "upi", label: "UPI" },
  { value: "card", label: "Card" },
  { value: "bank", label: "Bank Transfer" },
  { value: "online", label: "Online Payment" },
];

const PAYMENT_TYPES: PaymentMethodOption[] = [
  { value: "advance", label: "Advance" },
  { value: "partial", label: "Partial" },
  { value: "final", label: "Final" },
  { value: "refund", label: "Refund" },
];

interface DateRange {
  from: string;
  to: string;
}

interface OrderPaymentStatus {
  orderId: string;
  orderNumber: string;
  customerName: string;
  totalAmount: number;
  totalPaid: number;
  outstanding: number;
  status: "unpaid" | "partial" | "paid";
}

export default function PaymentsPage() {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [stats, setStats] = useState<PaymentStats | null>(null);
  const [orders, setOrders] = useState<any[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [orderPaymentStatuses, setOrderPaymentStatuses] = useState<OrderPaymentStatus[]>([]);

  // Filters
  const [search, setSearch] = useState("");
  const [methodFilter, setMethodFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [dateRange, setDateRange] = useState<DateRange>({ from: "", to: "" });
  const [orderPaymentStatusFilter, setOrderPaymentStatusFilter] = useState<"unpaid" | "partial" | "paid" | "">("");
  const [sortField, setSortField] = useState<keyof Payment>("paidAt");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [receiptDialogOpen, setReceiptDialogOpen] = useState(false);
  const [receiptPayment, setReceiptPayment] = useState<Payment | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [paymentToDelete, setPaymentToDelete] = useState<{ id: string; receiptNumber: string } | null>(null);

  useEffect(() => {
    const load = async () => {
      const [data, statData, orderData, customerData] = await Promise.all([
        paymentService.list(),
        paymentService.getStats(),
        orderService.list(),
        customerService.list(),
      ]);
      setPayments(data);
      setStats(statData);
      setOrders(orderData);
      setCustomers(customerData);

      // Deep links: /payments?customer=<id> or /payments?order=<orderNumber>
      const params = new URLSearchParams(window.location.search);
      const customerParam = params.get("customer");
      const orderParam = params.get("order");
      const receiptParam = params.get("receipt");
      if (customerParam) {
        const match = customerData.find((customer) => customer.id === customerParam);
        if (match) setSearch(match.fullName);
      } else if (orderParam) {
        setSearch(orderParam);
      } else if (receiptParam) {
        setSearch(receiptParam);
      }

      // Compute order payment statuses
      const statuses: OrderPaymentStatus[] = [];
      for (const order of orderData) {
        if (order.totalAmount <= 0) continue;
        const orderPayments = data.filter((p) => p.orderId === order.id && !p.isRefunded);
        const totalPaid = orderPayments.reduce((sum, p) => sum + p.amount, 0);
        let status: "unpaid" | "partial" | "paid";
        if (totalPaid >= order.totalAmount) status = "paid";
        else if (totalPaid > 0) status = "partial";
        else status = "unpaid";
        const customer = customerData.find((c) => c.id === order.customerId);
        statuses.push({
          orderId: order.id,
          orderNumber: order.orderNumber,
          customerName: customer?.fullName || "Unknown",
          totalAmount: order.totalAmount,
          totalPaid,
          outstanding: Math.max(0, order.totalAmount - totalPaid),
          status,
        });
      }
      setOrderPaymentStatuses(statuses);
      setLoading(false);
    };
    load();
  }, []);

  const filtered = useMemo(() => {
    return payments.filter((p) => {
      const matchesSearch =
        p.customerName.toLowerCase().includes(search.toLowerCase()) ||
        p.orderNumber.toLowerCase().includes(search.toLowerCase()) ||
        p.receiptNumber.toLowerCase().includes(search.toLowerCase());
      const matchesMethod = !methodFilter || p.method === methodFilter;
      const matchesType = !typeFilter || p.paymentType === typeFilter;

      // Date range filter
      let matchesDate = true;
      if (dateRange.from || dateRange.to) {
        const paidDate = p.paidAt.split("T")[0];
        if (dateRange.from && paidDate < dateRange.from) matchesDate = false;
        if (dateRange.to && paidDate > dateRange.to) matchesDate = false;
      }

      // Order payment status filter (filter payments belonging to orders with specific payment status)
      let matchesOrderPaymentStatus = true;
      if (orderPaymentStatusFilter) {
        const orderStatus = orderPaymentStatuses.find((ops) => ops.orderId === p.orderId);
        matchesOrderPaymentStatus = orderStatus?.status === orderPaymentStatusFilter;
      }

      return matchesSearch && matchesMethod && matchesType && matchesDate && matchesOrderPaymentStatus;
    });
  }, [payments, search, methodFilter, typeFilter, dateRange, orderPaymentStatusFilter, orderPaymentStatuses]);

  const sorted = useMemo(() => {
    return [...filtered].sort((a, b) => {
      const aVal = a[sortField] as string | number;
      const bVal = b[sortField] as string | number;
      if (aVal < bVal) return sortDirection === "asc" ? -1 : 1;
      if (aVal > bVal) return sortDirection === "asc" ? 1 : -1;
      return 0;
    });
  }, [filtered, sortField, sortDirection]);

  const totalPages = Math.ceil(sorted.length / PAGE_SIZE);
  const paginated = sorted.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const hasActiveFilters =
    search ||
    methodFilter ||
    typeFilter ||
    dateRange.from ||
    dateRange.to ||
    orderPaymentStatusFilter;

  const handleClearFilters = () => {
    setSearch("");
    setMethodFilter("");
    setTypeFilter("");
    setDateRange({ from: "", to: "" });
    setOrderPaymentStatusFilter("");
    setCurrentPage(1);
  };

  const handleAdd = () => setAddDialogOpen(true);

  const handleViewReceipt = (payment: Payment) => {
    setReceiptPayment(payment);
    setReceiptDialogOpen(true);
  };

  const handleDelete = (payment: Payment) => {
    setPaymentToDelete({ id: payment.id, receiptNumber: payment.receiptNumber });
    setDeleteDialogOpen(true);
  };

  const handleSuccess = () => {
    setAddDialogOpen(false);
    const load = async () => {
      const [data, statData, orderData, customerData] = await Promise.all([
        paymentService.list(),
        paymentService.getStats(),
        orderService.list(),
        customerService.list(),
      ]);
      setPayments(data);
      setStats(statData);
      setOrders(orderData);
      setCustomers(customerData);

      const statuses: OrderPaymentStatus[] = [];
      for (const order of orderData) {
        if (order.totalAmount <= 0) continue;
        const orderPayments = data.filter((p) => p.orderId === order.id && !p.isRefunded);
        const totalPaid = orderPayments.reduce((sum, p) => sum + p.amount, 0);
        let status: "unpaid" | "partial" | "paid";
        if (totalPaid >= order.totalAmount) status = "paid";
        else if (totalPaid > 0) status = "partial";
        else status = "unpaid";
        const customer = customerData.find((c) => c.id === order.customerId);
        statuses.push({
          orderId: order.id,
          orderNumber: order.orderNumber,
          customerName: customer?.fullName || "Unknown",
          totalAmount: order.totalAmount,
          totalPaid,
          outstanding: Math.max(0, order.totalAmount - totalPaid),
          status,
        });
      }
      setOrderPaymentStatuses(statuses);
    };
    load();
  };

  const handleRefund = async () => {
    if (paymentToDelete) {
      try {
        await paymentService.refund(paymentToDelete.id);
        toast.success("Payment refunded successfully");
        setPaymentToDelete(null);
        setDeleteDialogOpen(false);
        const [data, statData, orderData, customerData] = await Promise.all([
          paymentService.list(),
          paymentService.getStats(),
          orderService.list(),
          customerService.list(),
        ]);
        setPayments(data);
        setStats(statData);
        setOrders(orderData);
        setCustomers(customerData);

        const statuses: OrderPaymentStatus[] = [];
        for (const order of orderData) {
          if (order.totalAmount <= 0) continue;
          const orderPayments = data.filter((p) => p.orderId === order.id && !p.isRefunded);
          const totalPaid = orderPayments.reduce((sum, p) => sum + p.amount, 0);
          let status: "unpaid" | "partial" | "paid";
          if (totalPaid >= order.totalAmount) status = "paid";
          else if (totalPaid > 0) status = "partial";
          else status = "unpaid";
          const customer = customerData.find((c) => c.id === order.customerId);
          statuses.push({
            orderId: order.id,
            orderNumber: order.orderNumber,
            customerName: customer?.fullName || "Unknown",
            totalAmount: order.totalAmount,
            totalPaid,
            outstanding: Math.max(0, order.totalAmount - totalPaid),
            status,
          });
        }
        setOrderPaymentStatuses(statuses);
      } catch (error) {
        toast.error("Failed to process refund");
      }
    }
  };

  const statusVariant: Record<string, string> = {
    advance: "bg-accent-gold/10 text-accent-gold border-accent-gold/30",
    partial: "bg-warning-10 text-warning-700 border-warning-10",
    final: "bg-success-10 text-success-500 border-success-10",
    refund: "bg-danger-10 text-danger-500 border-danger-10",
  };

  const orderPaymentStatusLabels = {
    unpaid: "Unpaid Orders",
    partial: "Partially Paid Orders",
    paid: "Paid Orders",
  };

  const orderPaymentStatusIcons = {
    unpaid: <AlertCircle className="h-3 w-3" />,
    partial: <Clock className="h-3 w-3" />,
    paid: <CheckCircle2 className="h-3 w-3" />,
  };

  const orderPaymentStatusVariants: Record<string, string> = {
    unpaid: "bg-danger-10 text-danger-500 border-danger-10",
    partial: "bg-warning-10 text-warning-700 border-warning-10",
    paid: "bg-success-10 text-success-500 border-success-10",
  };

  // Count orders by payment status for filter badges
  const orderPaymentStatusCounts = useMemo(() => {
    const counts = { unpaid: 0, partial: 0, paid: 0 };
    for (const ops of orderPaymentStatuses) {
      counts[ops.status]++;
    }
    return counts;
  }, [orderPaymentStatuses]);

  if (loading) {
    return (
      <DashboardShell>
        <div className="flex flex-col items-center justify-center h-64">
          <div className="animate-pulse rounded-full h-10 w-10 bg-bg-secondary mb-2"></div>
          <p className="text-sm text-muted-text">Loading payments...</p>
        </div>
      </DashboardShell>
    );
  }

  return (
    <DashboardShell>
      {/* Header */}
      <div className="mb-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Payments</h1>
            <p className="text-secondary-text text-sm">Record and track customer payments</p>
          </div>
          <Button variant="navy" onClick={handleAdd} className="flex items-center gap-2">
            <Plus className="h-4 w-4" />
            Record Payment
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 mb-6">
        <Card className="border-input-border/50 bg-gradient-to-b from-accent-gold/10/50 to-bg-card border border-input-border/30">
          <CardContent className="p-5">
            <div className="text-sm font-semibold text-secondary-text">Total Order Value</div>
            <div className="text-2xl font-bold text-foreground mt-1">
              {formatCurrency(stats?.totalOrderValue ?? 0)}
            </div>
          </CardContent>
        </Card>
        <Card className="border-input-border/50 bg-gradient-to-b from-accent-gold/10/50 to-bg-card border border-input-border/30">
          <CardContent className="p-5">
            <div className="text-sm font-semibold text-secondary-text">Total Received</div>
            <div className="text-2xl font-bold text-foreground mt-1">
              {formatCurrency(stats?.totalReceived ?? 0)}
            </div>
          </CardContent>
        </Card>
        <Card className="border-input-border/50 bg-gradient-to-b from-accent-gold/10/50 to-bg-card border border-input-border/30">
          <CardContent className="p-5">
            <div className="text-sm font-semibold text-secondary-text">Pending Balance</div>
            <div className="text-2xl font-bold text-foreground mt-1">
              {formatCurrency(stats?.totalPending ?? 0)}
            </div>
          </CardContent>
        </Card>
        <Card className="border-input-border/50 bg-gradient-to-b from-accent-gold/10/50 to-bg-card border border-input-border/30">
          <CardContent className="p-5">
            <div className="text-sm font-semibold text-secondary-text">Received Today</div>
            <div className="text-2xl font-bold text-foreground mt-1">
              {formatCurrency(stats?.receivedToday ?? 0)}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Order Payment Status Quick Filters */}
      <Card className="border-input-border shadow-sm mb-4">
        <CardContent className="p-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-medium text-secondary-text">Filter by Order Payment Status:</span>
            <button
              onClick={() => {
                setOrderPaymentStatusFilter("");
                setCurrentPage(1);
              }}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                !orderPaymentStatusFilter
                  ? "bg-accent-gold text-button-text"
                  : "text-secondary-text hover:bg-bg-input"
                }`}
            >
              All
            </button>
            {([
              { key: "paid", label: "Paid", icon: <CheckCircle2 className="h-3 w-3" /> },
              { key: "partial", label: "Partial", icon: <Clock className="h-3 w-3" /> },
              { key: "unpaid", label: "Unpaid", icon: <AlertCircle className="h-3 w-3" /> },
            ] as const).map(({ key, label, icon }) => (
              <button
                key={key}
                onClick={() => {
                  setOrderPaymentStatusFilter(key);
                  setCurrentPage(1);
                }}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                  orderPaymentStatusFilter === key
                    ? "bg-accent-gold text-button-text"
                    : `hover:bg-bg-input ${orderPaymentStatusVariants[key]}`
                }`}
              >
                {icon} {label} <span className="bg-bg-card/50 px-1.5 py-0.5 rounded-full text-xs">{orderPaymentStatusCounts[key]}</span>
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Search & Filter Bar */}
      <Card className="border-input-border shadow-sm mb-6">
        <CardContent className="p-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
            {/* Search */}
            <div className="relative lg:col-span-3 xl:col-span-2">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-text" />
              <Input
                placeholder="Search by customer, order, or receipt..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setCurrentPage(1);
                }}
                className="pl-10 w-full"
              />
            </div>

            {/* Payment Method Filter */}
            <div className="relative">
              <CreditCard className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-text" />
              <select
                value={methodFilter}
                onChange={(e) => {
                  setMethodFilter(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full pl-9 pr-4 h-9 rounded-md border border-input-border bg-bg-card text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold"
              >
                <option value="">Method</option>
                {PAYMENT_METHODS.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </div>

            {/* Payment Type Filter */}
            <div className="relative">
              <FileText className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-text" />
              <select
                value={typeFilter}
                onChange={(e) => {
                  setTypeFilter(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full pl-9 pr-4 h-9 rounded-md border border-input-border bg-bg-card text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold"
              >
                <option value="">Type</option>
                {PAYMENT_TYPES.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </div>

            {/* Date Range */}
            <div className="relative lg:col-span-3 xl:col-span-2">
              <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-text" />
              <input
                type="date"
                value={dateRange.from}
                onChange={(e) => {
                  setDateRange((prev) => ({ ...prev, from: e.target.value }));
                  setCurrentPage(1);
                }}
                placeholder="From"
                className="w-full pl-10 pr-4 h-9 rounded-md border border-input-border bg-bg-card text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold"
              />
            </div>
            <div className="relative lg:col-span-3 xl:col-span-2 xl:col-start-5">
              <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-text" />
              <input
                type="date"
                value={dateRange.to}
                onChange={(e) => {
                  setDateRange((prev) => ({ ...prev, to: e.target.value }));
                  setCurrentPage(1);
                }}
                placeholder="To"
                className="w-full pl-10 pr-4 h-9 rounded-md border border-input-border bg-bg-card text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold"
              />
            </div>
          </div>

          {/* Reset & Sort */}
          <div className="flex flex-col gap-2 lg:flex-row lg:items-end lg:justify-between pt-4 border-t border-input-border">
            {hasActiveFilters && (
              <Button variant="outline" onClick={handleClearFilters} className="w-full lg:w-auto">
                <X className="h-4 w-4 mr-2" />
                Clear Filters
              </Button>
            )}
            <div className="flex items-center gap-2 w-full lg:w-auto">
              <span className="text-sm text-muted-text">Sort by:</span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setSortField("paidAt");
                  setSortDirection(sortField === "paidAt" && sortDirection === "asc" ? "desc" : "asc");
                }}
                className="h-8 px-3 text-xs flex-1"
              >
                Date {sortField === "paidAt" ? (sortDirection === "asc" ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />) : ""}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setSortField("amount");
                  setSortDirection(sortField === "amount" && sortDirection === "asc" ? "desc" : "asc");
                }}
                className="h-8 px-3 text-xs flex-1"
              >
                Amount {sortField === "amount" ? (sortDirection === "asc" ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />) : ""}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setSortField("customerName");
                  setSortDirection(sortField === "customerName" && sortDirection === "asc" ? "desc" : "asc");
                }}
                className="h-8 px-3 text-xs flex-1"
              >
                Customer {sortField === "customerName" ? (sortDirection === "asc" ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />) : ""}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setSortField("method");
                  setSortDirection(sortField === "method" && sortDirection === "asc" ? "desc" : "asc");
                }}
                className="h-8 px-3 text-xs flex-1"
              >
                Method {sortField === "method" ? (sortDirection === "asc" ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />) : ""}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {payments.length === 0 && (
        <div className="flex flex-col items-center justify-center text-center py-12">
          <div className="w-16 h-16 rounded-full bg-bg-input flex items-center justify-center mb-4 text-muted-text">
            <CreditCard className="h-8 w-8" />
          </div>
          <h3 className="text-lg font-semibold text-foreground mb-2">No Payments</h3>
          <p className="text-muted-text mb-6 max-w-sm">
            No payment records found. Record your first payment to get started.
          </p>
          <Button variant="navy" onClick={handleAdd}>
            Record Payment
          </Button>
        </div>
      )}

      {payments.length > 0 && (
        <Card className="border-input-border shadow-sm">
          <CardHeader>
            <CardTitle>Payment History ({sorted.length})</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Receipt #</TableHead>
                    <TableHead>Order</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead className="text-center">Amount</TableHead>
                    <TableHead className="text-center">Method</TableHead>
                    <TableHead className="text-center">Type</TableHead>
                    <TableHead className="text-center">Date</TableHead>
                    <TableHead className="text-center">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginated.map((p) => (
                    <TableRow key={p.id}>
                      <TableCell className="font-medium text-secondary-text">
                        {p.receiptNumber}
                      </TableCell>
                      <TableCell className="text-sm text-secondary-text">
                        {p.orderNumber}
                      </TableCell>
                      <TableCell className="text-sm text-secondary-text">
                        {p.customerName}
                      </TableCell>
                      <TableCell className="text-center text-sm font-medium text-secondary-text">
                        {formatCurrency(p.amount)}
                      </TableCell>
                      <TableCell className="text-center text-sm">
                        <Badge variant="gold" className="text-[10px] px-2 py-0.5">
                          {p.method}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-center text-sm">
                        <Badge variant={statusVariant[p.paymentType] as any} className="text-[10px] px-2 py-0.5">
                          {p.paymentType}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-center text-sm text-muted-text">
                        {formatDate(p.paidAt)}
                      </TableCell>
                      <TableCell className="text-center">
                        <div className="flex items-center justify-center gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-8 px-2"
                            onClick={() => handleViewReceipt(p)}
                          >
                            <FileText className="h-3 w-3" />
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            className="h-8 px-2 text-xs"
                            onClick={() => handleDelete(p)}
                          >
                            <AlertCircle className="h-3 w-3" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between px-4 py-3 border-t border-input-border bg-bg-input">
                <div className="text-sm text-muted-text">
                  Showing <span className="font-medium">{((currentPage - 1) * PAGE_SIZE) + 1}</span> to{" "}
                  <span className="font-medium">{Math.min(currentPage * PAGE_SIZE, sorted.length)}</span> of{" "}
                  <span className="font-medium">{sorted.length}</span> results
                </div>
                <div className="flex gap-1">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={currentPage === 1}
                    onClick={() => setCurrentPage(currentPage - 1)}
                    className="h-8 px-3"
                  >
                    Previous
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={currentPage === totalPages}
                    onClick={() => setCurrentPage(currentPage + 1)}
                    className="h-8 px-3"
                  >
                    Next
                  </Button>
                  <span className="text-xs text-muted-text">
                    Page {currentPage} of {totalPages}
                  </span>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Add Payment Dialog */}
      <PaymentFormDialog open={addDialogOpen} onOpenChange={setAddDialogOpen} onSuccess={handleSuccess} />

      {/* Payment Receipt Dialog */}
      {receiptPayment && (
        <PaymentReceipt
          payment={receiptPayment}
          onPrint={() => {
            // Print handled in component
          }}
          onClose={() => setReceiptDialogOpen(false)}
        />
      )}

      {/* Refund Confirmation Dialog */}
      {paymentToDelete && (
        <ConfirmationDialog
          open={deleteDialogOpen}
          onOpenChange={(open) => setDeleteDialogOpen(open)}
          title="Refund Payment"
          description={`Are you sure you want to refund payment ${paymentToDelete.receiptNumber}? This will mark the payment as refunded.`}
          confirmLabel="Refund"
          cancelLabel="Cancel"
          variant="destructive"
          icon={<AlertCircle className="h-5 w-5 text-warning-700" />}
          onConfirm={handleRefund}
        />
      )}
    </DashboardShell>
  );
}



