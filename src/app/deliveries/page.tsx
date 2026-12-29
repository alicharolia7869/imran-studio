"use client";

import * as React from "react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Truck, Clock, Calendar, Search, X, ChevronUp, ChevronDown, Package, CheckCircle2, AlertCircle, RefreshCw } from "lucide-react";
import { formatDate, getDaysRemaining, isOverdue } from "@/lib/utils";
import { orderService } from "@/services/order.service";
import { deliveryService } from "@/services/delivery.service";
import { customerService } from "@/services/customer.service";
import { useEffect, useState, useMemo, useCallback } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { Order } from "@/types/order";
import type { Delivery } from "@/types/delivery";

const statusConfig: Record<string, { label: string; variant: string; icon: React.ReactNode }> = {
  pending: { label: "Pending", variant: "bg-accent-gold/10 text-secondary-text border-input-border", icon: <Package className="h-3 w-3" /> },
  out_for_delivery: { label: "Ready for Delivery", variant: "bg-accent-gold/10 text-accent-gold border-accent-gold/30", icon: <Truck className="h-3 w-3" /> },
  delivered: { label: "Delivered", variant: "bg-success-10 text-success-500 border-success-10", icon: <CheckCircle2 className="h-3 w-3" /> },
  overdue: { label: "Overdue", variant: "bg-danger-10 text-danger-500 border-danger-10", icon: <AlertCircle className="h-3 w-3" /> },
  due_today: { label: "Due Today", variant: "bg-warning-50 text-warning-700 border-warning-200", icon: <Clock className="h-3 w-3" /> },
  upcoming: { label: "Upcoming", variant: "bg-bg-input text-secondary-text border-input-border", icon: <Calendar className="h-3 w-3" /> },
};

type DeliveryFilter = "all" | "today" | "upcoming" | "overdue" | "ready" | "scheduled" | "completed";

interface DateRange {
  from: string;
  to: string;
}

interface DeliveryRow {
  id: string;
  orderId: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  garmentType: string;
  expectedDelivery: string;
  actualDelivery?: string;
  status: keyof typeof statusConfig;
  orderStatus: Order["status"];
  deliveryId?: string;
  deliveryStatus?: Delivery["status"];
}

function localDateKey(value: string | Date): string {
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "";
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(
    date.getDate()
  ).padStart(2, "0")}`;
}

export default function DeliveriesPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [deliveries, setDeliveries] = useState<Delivery[]>([]);
  const [customers, setCustomers] = useState<Map<string, { fullName: string; phone: string }>>(new Map());
  const [filter, setFilter] = useState<DeliveryFilter>("all");
  const [search, setSearch] = useState("");
  const [dateRange, setDateRange] = useState<DateRange>({ from: "", to: "" });
  const [sortField, setSortField] = useState<keyof DeliveryRow>("expectedDelivery");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false);

  const [confirmOrder, setConfirmOrder] = useState<DeliveryRow | null>(null);
  const [rescheduleOrder, setRescheduleOrder] = useState<DeliveryRow | null>(null);
  const [rescheduleDate, setRescheduleDate] = useState("");

  const PAGE_SIZE = 10;

  const load = useCallback(async () => {
    const [orderData, deliveryData, customerData] = await Promise.all([
      orderService.list(),
      deliveryService.list(),
      customerService.list(),
    ]);
    setOrders(orderData);
    setDeliveries(deliveryData);
    setCustomers(
      new Map(customerData.map((customer) => [customer.id, { fullName: customer.fullName, phone: customer.phone }]))
    );
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const rows = useMemo((): DeliveryRow[] => {
    const today = localDateKey(new Date());
    const deliveryByOrder = new Map(deliveries.map((delivery) => [delivery.orderId, delivery]));

    return orders
      .filter((order) => order.status !== "cancelled" && order.status !== "draft")
      .map((order) => {
        const customer = customers.get(order.customerId);
        const delivery = deliveryByOrder.get(order.id);
        const expectedKey = localDateKey(order.expectedDelivery);
        const delivered =
          order.status === "delivered" || delivery?.status === "delivered" || Boolean(order.actualDelivery);

        let status: keyof typeof statusConfig;
        if (delivered) status = "delivered";
        else if (expectedKey < today) status = "overdue";
        else if (expectedKey === today) status = "due_today";
        else if (order.status === "ready") status = "out_for_delivery";
        else if (delivery) status = delivery.status === "overdue" ? "overdue" : "pending";
        else status = "upcoming";

        return {
          id: delivery?.id || order.id,
          orderId: order.id,
          orderNumber: order.orderNumber,
          customerName: customer?.fullName || delivery?.customerName || "Unknown",
          customerPhone: customer?.phone || delivery?.customerPhone || "",
          garmentType: order.garmentType,
          expectedDelivery: order.expectedDelivery,
          actualDelivery: order.actualDelivery || delivery?.actualDelivery,
          status,
          orderStatus: order.status,
          deliveryId: delivery?.id,
          deliveryStatus: delivery?.status,
        };
      })
      .sort((a, b) => new Date(a.expectedDelivery).getTime() - new Date(b.expectedDelivery).getTime());
  }, [orders, deliveries, customers]);

  // Deep link from order detail: /deliveries?order=<orderId>
  useEffect(() => {
    if (loading) return;
    const params = new URLSearchParams(window.location.search);
    const orderParam = params.get("order");
    if (orderParam) {
      const row = rows.find((item) => item.orderId === orderParam || item.deliveryId === orderParam);
      if (row && row.status !== "delivered") {
        setConfirmOrder(row);
      }
    }
  }, [loading, rows]);

  const filtered = useMemo((): DeliveryRow[] => {
    return rows.filter((row) => {
      const matchesSearch =
        row.orderNumber.toLowerCase().includes(search.toLowerCase()) ||
        row.customerName.toLowerCase().includes(search.toLowerCase()) ||
        row.garmentType.toLowerCase().includes(search.toLowerCase());

      let matchesFilter = true;
      switch (filter) {
        case "today":
          matchesFilter = row.status === "due_today";
          break;
        case "upcoming":
          matchesFilter = row.status === "upcoming" || row.status === "pending";
          break;
        case "overdue":
          matchesFilter = row.status === "overdue";
          break;
        case "ready":
          matchesFilter = row.status === "out_for_delivery" || row.orderStatus === "ready";
          break;
        case "scheduled":
          matchesFilter = row.status !== "delivered";
          break;
        case "completed":
          matchesFilter = row.status === "delivered";
          break;
        default:
          matchesFilter = true;
      }

      let matchesDateRange = true;
      if (dateRange.from || dateRange.to) {
        const expectedDate = localDateKey(row.expectedDelivery);
        if (dateRange.from && expectedDate < dateRange.from) matchesDateRange = false;
        if (dateRange.to && expectedDate > dateRange.to) matchesDateRange = false;
      }

      return matchesSearch && matchesFilter && matchesDateRange;
    });
  }, [rows, search, filter, dateRange]);

  const sorted = useMemo((): DeliveryRow[] => {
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

  const hasActiveFilters = Boolean(search) || filter !== "all" || Boolean(dateRange.from) || Boolean(dateRange.to);

  const handleClearFilters = () => {
    setSearch("");
    setFilter("all");
    setDateRange({ from: "", to: "" });
    setCurrentPage(1);
  };

  const counts: Record<DeliveryFilter, number> = {
    all: rows.length,
    today: rows.filter((row) => row.status === "due_today").length,
    upcoming: rows.filter((row) => row.status === "upcoming" || row.status === "pending").length,
    overdue: rows.filter((row) => row.status === "overdue").length,
    ready: rows.filter((row) => row.status === "out_for_delivery" || row.orderStatus === "ready").length,
    scheduled: rows.filter((row) => row.status !== "delivered").length,
    completed: rows.filter((row) => row.status === "delivered").length,
  };

  const openReschedule = (row: DeliveryRow) => {
    setRescheduleOrder(row);
    setRescheduleDate(row.expectedDelivery.slice(0, 10));
  };

  const handleConfirmDelivery = async () => {
    if (!confirmOrder) return;
    setWorking(true);
    try {
      await deliveryService.markOrderDelivered(confirmOrder.orderId);
      toast.success(`${confirmOrder.orderNumber} marked as delivered`);
      setConfirmOrder(null);
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not confirm delivery");
    } finally {
      setWorking(false);
    }
  };

  const handleReschedule = async () => {
    if (!rescheduleOrder) return;
    setWorking(true);
    try {
      if (rescheduleOrder.deliveryId) {
        await deliveryService.reschedule(rescheduleOrder.deliveryId, rescheduleDate);
      } else {
        await deliveryService.schedule({
          orderId: rescheduleOrder.orderId,
          expectedDelivery: rescheduleDate,
          notes: "Rescheduled from delivery management",
        });
      }
      toast.success(`Delivery for ${rescheduleOrder.orderNumber} rescheduled`);
      setRescheduleOrder(null);
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not reschedule delivery");
    } finally {
      setWorking(false);
    }
  };

  if (loading) {
    return (
      <DashboardShell>
        <div className="flex flex-col items-center justify-center h-64">
          <div className="animate-pulse rounded-full h-10 w-10 bg-bg-secondary mb-2" />
          <p className="text-sm text-muted-text">Loading deliveries...</p>
        </div>
      </DashboardShell>
    );
  }

  return (
    <DashboardShell>
      <div className="mb-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Delivery Management</h1>
            <p className="text-secondary-text text-sm">Schedule, reschedule and confirm order deliveries</p>
          </div>
          <Link href="/orders">
            <Button variant="outline">
              <Package className="h-4 w-4 mr-2" />
              Open Orders
            </Button>
          </Link>
        </div>
      </div>

      {/* Filter Tabs */}
      <Card className="border-input-border shadow-sm mb-6">
        <CardContent className="p-2">
          <div className="flex flex-wrap gap-1 overflow-x-auto pb-2">
            {([
              { key: "all", label: "All", icon: <Package className="h-3 w-3" /> },
              { key: "today", label: "Today", icon: <Clock className="h-3 w-3" /> },
              { key: "upcoming", label: "Upcoming", icon: <Calendar className="h-3 w-3" /> },
              { key: "overdue", label: "Overdue", icon: <AlertCircle className="h-3 w-3" /> },
              { key: "ready", label: "Ready", icon: <Truck className="h-3 w-3" /> },
              { key: "scheduled", label: "Scheduled", icon: <Calendar className="h-3 w-3" /> },
              { key: "completed", label: "Completed", icon: <CheckCircle2 className="h-3 w-3" /> },
            ] as const).map(({ key, label, icon }) => (
              <button
                key={key}
                onClick={() => {
                  setFilter(key);
                  setCurrentPage(1);
                }}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                  filter === key ? "bg-accent-gold text-button-text shadow-sm" : "text-secondary-text hover:bg-bg-input"
                }`}
              >
                {icon}
                {label}{" "}
                <span className="bg-bg-input text-secondary-text px-1.5 py-0.5 rounded-full text-xs">{counts[key]}</span>
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Search & Filter Bar */}
      <Card className="border-input-border shadow-sm mb-6">
        <CardContent className="p-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-text" />
              <input
                type="search"
                placeholder="Search by order #, customer, garment..."
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setCurrentPage(1);
                }}
                className="w-full pl-10 pr-4 h-9 rounded-md border border-input-border bg-bg-card text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold"
              />
            </div>
            <div className="relative">
              <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-text" />
              <input
                type="date"
                value={dateRange.from}
                onChange={(event) => {
                  setDateRange((prev) => ({ ...prev, from: event.target.value }));
                  setCurrentPage(1);
                }}
                className="w-full pl-10 pr-4 h-9 rounded-md border border-input-border bg-bg-card text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold"
              />
            </div>
            <div className="relative">
              <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-text" />
              <input
                type="date"
                value={dateRange.to}
                onChange={(event) => {
                  setDateRange((prev) => ({ ...prev, to: event.target.value }));
                  setCurrentPage(1);
                }}
                className="w-full pl-10 pr-4 h-9 rounded-md border border-input-border bg-bg-card text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold"
              />
            </div>
            <div className="flex items-end gap-2">
              {hasActiveFilters && (
                <Button variant="outline" onClick={handleClearFilters} className="w-full lg:w-auto">
                  <X className="h-4 w-4 mr-2" />
                  Clear Filters
                </Button>
              )}
              <div className="flex items-center gap-2">
                <span className="text-sm text-muted-text">Sort:</span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setSortField("expectedDelivery");
                    setSortDirection(sortField === "expectedDelivery" && sortDirection === "asc" ? "desc" : "asc");
                  }}
                  className="h-8 px-3 text-xs"
                >
                  Date {sortField === "expectedDelivery" ? (sortDirection === "asc" ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />) : ""}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setSortField("customerName");
                    setSortDirection(sortField === "customerName" && sortDirection === "asc" ? "desc" : "asc");
                  }}
                  className="h-8 px-3 text-xs"
                >
                  Customer {sortField === "customerName" ? (sortDirection === "asc" ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />) : ""}
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {rows.length === 0 ? (
        <div className="flex flex-col items-center justify-center text-center py-12">
          <div className="w-16 h-16 rounded-full bg-bg-input flex items-center justify-center mb-4 text-muted-text">
            <Truck className="h-8 w-8" />
          </div>
          <h3 className="text-lg font-semibold text-foreground mb-2">No Deliveries</h3>
          <p className="text-muted-text mb-6 max-w-sm">
            No orders are awaiting delivery. Create an order to schedule a delivery.
          </p>
          <Link href="/orders/new">
            <Button variant="navy">Create Order</Button>
          </Link>
        </div>
      ) : (
        <Card className="border-input-border shadow-sm">
          <CardHeader>
            <CardTitle>Deliveries ({sorted.length})</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Order #</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead>Phone</TableHead>
                    <TableHead>Garment</TableHead>
                    <TableHead className="text-center">Expected Date</TableHead>
                    <TableHead className="text-center">Status</TableHead>
                    <TableHead className="text-center">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginated.map((row) => {
                    const config = statusConfig[row.status];
                    const daysRemaining = getDaysRemaining(row.expectedDelivery);
                    const overdueDelivery = isOverdue(row.expectedDelivery) && row.status !== "delivered";
                    const delivered = row.status === "delivered";

                    return (
                      <TableRow key={`${row.orderId}-${row.id}`}>
                        <TableCell className="font-medium text-secondary-text">
                          <Link href={`/orders/${row.orderId}`} className="hover:text-accent-gold">
                            {row.orderNumber}
                          </Link>
                        </TableCell>
                        <TableCell>{row.customerName}</TableCell>
                        <TableCell>{row.customerPhone}</TableCell>
                        <TableCell className="text-sm text-secondary-text">{row.garmentType}</TableCell>
                        <TableCell className="text-center text-sm">
                          <div
                            className={`font-medium ${
                              overdueDelivery
                                ? "text-danger-500"
                                : daysRemaining <= 7 && daysRemaining >= 0
                                  ? "text-warning-700"
                                  : "text-success-500"
                            }`}
                          >
                            {delivered
                              ? "Completed"
                              : overdueDelivery
                                ? "Overdue"
                                : daysRemaining === 0
                                  ? "Today"
                                  : `In ${daysRemaining} days`}
                          </div>
                          <div className="text-xs text-muted-text">{formatDate(row.expectedDelivery)}</div>
                          {row.actualDelivery && (
                            <div className="text-xs text-success-500 mt-0.5">
                              Delivered: {formatDate(row.actualDelivery)}
                            </div>
                          )}
                        </TableCell>
                        <TableCell className="text-center">
                          <Badge variant={config.variant as any} className="flex items-center gap-1">
                            {config.icon} {config.label}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-center">
                          <div className="flex items-center justify-center gap-1">
                            <Link href={`/tracking/${row.orderId}`}>
                              <Button size="sm" variant="outline" className="h-8 px-2">
                                Track
                              </Button>
                            </Link>
                            {!delivered && (
                              <>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="h-8 px-2"
                                  onClick={() => openReschedule(row)}
                                >
                                  <RefreshCw className="h-3 w-3" />
                                </Button>
                                <Button
                                  size="sm"
                                  variant="gold"
                                  className="h-8 px-2"
                                  onClick={() => setConfirmOrder(row)}
                                >
                                  <CheckCircle2 className="h-3 w-3" />
                                </Button>
                              </>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>

            {totalPages > 1 && (
              <div className="flex items-center justify-between px-4 py-3 border-t border-input-border bg-bg-input">
                <div className="text-sm text-muted-text">
                  Showing <span className="font-medium">{(currentPage - 1) * PAGE_SIZE + 1}</span> to{" "}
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

      <ConfirmationDialog
        open={Boolean(confirmOrder)}
        onOpenChange={(open) => {
          if (!open) setConfirmOrder(null);
        }}
        title="Confirm Delivery"
        description={
          confirmOrder
            ? `Mark ${confirmOrder.orderNumber} for ${confirmOrder.customerName} as delivered? The order status will update and any outstanding balance stays unpaid.`
            : ""
        }
        confirmLabel={working ? "Confirming..." : "Confirm Delivery"}
        onConfirm={handleConfirmDelivery}
        icon={<CheckCircle2 className="h-5 w-5 text-success-500" />}
      />

      <Dialog open={Boolean(rescheduleOrder)} onOpenChange={(open) => !open && setRescheduleOrder(null)}>
        <DialogContent>
          <DialogClose />
          <DialogHeader>
            <DialogTitle>Reschedule Delivery</DialogTitle>
            <DialogDescription>
              Choose a new expected delivery date for {rescheduleOrder?.orderNumber}.
            </DialogDescription>
          </DialogHeader>
          <div className="py-2">
            <Input
              type="date"
              value={rescheduleDate}
              onChange={(event) => setRescheduleDate(event.target.value)}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRescheduleOrder(null)} disabled={working}>
              Cancel
            </Button>
            <Button variant="navy" onClick={handleReschedule} disabled={working || !rescheduleDate}>
              {working ? "Saving..." : "Save Date"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardShell>
  );
}



