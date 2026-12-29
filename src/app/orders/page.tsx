"use client";

import { DashboardShell } from "@/components/layout/dashboard-shell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Plus, Search, Calendar, Clock, ChevronUp, ChevronDown, Filter, X, ShoppingBag, Package } from "lucide-react";
import { formatCurrency, formatDate, getOrderStatusConfig, getPaymentStatusBadge, getDaysRemaining, isOverdue } from "@/lib/utils";
import { orderService } from "@/services/order.service";
import { customerService } from "@/services/customer.service";
import { paymentService } from "@/services/payment.service";
import { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

const PAGE_SIZE = 10;

const statusVariant: Record<string, string> = {
  draft: "bg-bg-input text-secondary-text border-input-border",
  confirmed: "bg-accent-gold/10 text-accent-gold border-accent-gold/30",
  in_progress: "bg-accent-gold/10 text-secondary-text border-input-border",
  ready: "bg-accent-gold/10 text-accent-gold border-accent-gold/30",
  delivered: "bg-success-10 text-success-500 border-success-10",
  cancelled: "bg-danger-10 text-danger-500 border-danger-10",
};

const statusLabel: Record<string, string> = {
  draft: "Draft",
  confirmed: "Confirmed",
  in_progress: "In Progress",
  ready: "Ready for Delivery",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

interface DateRange {
  from: string;
  to: string;
}

export default function OrdersPage() {
  const [orders, setOrders] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [garmentTypeFilter, setGarmentTypeFilter] = useState("");
  const [orderDateRange, setOrderDateRange] = useState<DateRange>({ from: "", to: "" });
  const [expectedDeliveryRange, setExpectedDeliveryRange] = useState<DateRange>({ from: "", to: "" });
  const [filterOverdue, setFilterOverdue] = useState(false);
  const [paymentStatusFilter, setPaymentStatusFilter] = useState("");
  const [sortField, setSortField] = useState<keyof any>("createdAt");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [customers, setCustomers] = useState<any[]>([]);
  const [garmentTypes, setGarmentTypes] = useState<string[]>([]);
  const router = useRouter();

  useEffect(() => {
    const load = async () => {
      const [orderData, customerData] = await Promise.all([
        orderService.list(),
        customerService.list(),
      ]);
      setOrders(orderData);
      setCustomers(customerData);
      // Extract unique garment types
      const types = [...new Set(orderData.map((o) => o.garmentType))].sort();
      setGarmentTypes(types);

      // Deep link: /orders?customer=<id>
      const params = new URLSearchParams(window.location.search);
      const customerParam = params.get("customer");
      if (customerParam) {
        const match = customerData.find((customer) => customer.id === customerParam);
        if (match) setSearch(match.fullName);
      }
      setLoading(false);
    };
    load();
  }, []);

  const filtered = useMemo(() => {
    return orders.filter((o) => {
      const customer = customers.find((c) => c.id === o.customerId);
      const customerName = customer?.fullName || "";

      // Search filter
      const matchesSearch =
        o.orderNumber.toLowerCase().includes(search.toLowerCase()) ||
        customerName.toLowerCase().includes(search.toLowerCase()) ||
        o.garmentType.toLowerCase().includes(search.toLowerCase());

      // Status filter
      const matchesStatus = !statusFilter || o.status === statusFilter;

      // Garment type filter
      const matchesGarmentType = !garmentTypeFilter || o.garmentType === garmentTypeFilter;

      // Order date range filter
      let matchesOrderDate = true;
      if (orderDateRange.from || orderDateRange.to) {
        const createdDate = o.createdAt.split("T")[0];
        if (orderDateRange.from && createdDate < orderDateRange.from) matchesOrderDate = false;
        if (orderDateRange.to && createdDate > orderDateRange.to) matchesOrderDate = false;
      }

      // Expected delivery date range filter
      let matchesExpectedDelivery = true;
      if (expectedDeliveryRange.from || expectedDeliveryRange.to) {
        const expectedDate = o.expectedDelivery.split("T")[0];
        if (expectedDeliveryRange.from && expectedDate < expectedDeliveryRange.from) matchesExpectedDelivery = false;
        if (expectedDeliveryRange.to && expectedDate > expectedDeliveryRange.to) matchesExpectedDelivery = false;
      }

      // Overdue filter
      const matchesOverdue = !filterOverdue || (isOverdue(o.expectedDelivery) && o.status !== "delivered" && o.status !== "cancelled");

      // Payment status filter
      const matchesPaymentStatus = !paymentStatusFilter || o.paymentStatus === paymentStatusFilter;

      return (
        matchesSearch &&
        matchesStatus &&
        matchesGarmentType &&
        matchesOrderDate &&
        matchesExpectedDelivery &&
        matchesOverdue &&
        matchesPaymentStatus
      );
    });
  }, [
    orders,
    customers,
    search,
    statusFilter,
    garmentTypeFilter,
    orderDateRange,
    expectedDeliveryRange,
    filterOverdue,
    paymentStatusFilter,
  ]);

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
    statusFilter ||
    garmentTypeFilter ||
    orderDateRange.from ||
    orderDateRange.to ||
    expectedDeliveryRange.from ||
    expectedDeliveryRange.to ||
    filterOverdue ||
    paymentStatusFilter;

  const handleClearFilters = () => {
    setSearch("");
    setStatusFilter("");
    setGarmentTypeFilter("");
    setOrderDateRange({ from: "", to: "" });
    setExpectedDeliveryRange({ from: "", to: "" });
    setFilterOverdue(false);
    setPaymentStatusFilter("");
    setCurrentPage(1);
  };

  if (loading) {
    return (
      <DashboardShell>
        <div className="flex flex-col items-center justify-center h-64">
          <div className="animate-pulse rounded-full h-10 w-10 bg-bg-secondary mb-2"></div>
          <p className="text-sm text-muted-text">Loading orders...</p>
        </div>
      </DashboardShell>
    );
  }

  return (
    <DashboardShell>
      <div className="mb-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Orders</h1>
            <p className="text-secondary-text text-sm">Track all tailoring orders</p>
          </div>
          <Button variant="navy" onClick={() => router.push("/orders/new")} className="flex items-center gap-2">
            <Plus className="h-4 w-4" /> New Order
          </Button>
        </div>
      </div>

      {/* Search & Filter Bar */}
      <Card className="border-input-border shadow-sm mb-6">
        <CardContent className="p-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4">
            {/* Search */}
            <div className="relative lg:col-span-3 xl:col-span-2">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-text" />
              <input
                type="text"
                placeholder="Search by order #, customer, garment..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full pl-10 pr-4 h-9 rounded-md border border-input-border bg-bg-card text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold"
              />
            </div>

            {/* Status Filter */}
            <div className="relative">
              <Filter className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-text" />
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full pl-9 pr-4 h-9 rounded-md border border-input-border bg-bg-card text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold"
              >
                <option value="">Order Status</option>
                <option value="draft">Draft</option>
                <option value="confirmed">Confirmed</option>
                <option value="in_progress">In Progress</option>
                <option value="ready">Ready for Delivery</option>
                <option value="delivered">Delivered</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>

            {/* Garment Type Filter */}
            <div className="relative">
              <ShoppingBag className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-text" />
              <select
                value={garmentTypeFilter}
                onChange={(e) => {
                  setGarmentTypeFilter(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full pl-9 pr-4 h-9 rounded-md border border-input-border bg-bg-card text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold"
              >
                <option value="">Garment Type</option>
                {garmentTypes.map((type) => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
            </div>

            {/* Payment Status Filter */}
            <div className="relative">
              <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-text" />
              <select
                value={paymentStatusFilter}
                onChange={(e) => {
                  setPaymentStatusFilter(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full pl-9 pr-4 h-9 rounded-md border border-input-border bg-bg-card text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold"
              >
                <option value="">Payment Status</option>
                <option value="unpaid">Unpaid</option>
                <option value="partial">Partial</option>
                <option value="paid">Paid</option>
              </select>
            </div>

            {/* Overdue Toggle */}
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={filterOverdue}
                onChange={(e) => {
                  setFilterOverdue(e.target.checked);
                  setCurrentPage(1);
                }}
                className="rounded border-input-border text-secondary-text focus:ring-accent-gold h-4 w-4"
              />
              <span className="text-sm text-foreground">Overdue Only</span>
            </label>
          </div>

          {/* Date Ranges Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-2 lg:grid-cols-4 gap-4 pt-2 border-t border-input-border">
            <div className="relative">
              <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-text" />
              <input
                type="date"
                value={orderDateRange.from}
                onChange={(e) => {
                  setOrderDateRange((prev) => ({ ...prev, from: e.target.value }));
                  setCurrentPage(1);
                }}
                placeholder="Order Date From"
                className="w-full pl-10 pr-4 h-9 rounded-md border border-input-border bg-bg-card text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold"
              />
            </div>
            <div className="relative">
              <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-text" />
              <input
                type="date"
                value={orderDateRange.to}
                onChange={(e) => {
                  setOrderDateRange((prev) => ({ ...prev, to: e.target.value }));
                  setCurrentPage(1);
                }}
                placeholder="Order Date To"
                className="w-full pl-10 pr-4 h-9 rounded-md border border-input-border bg-bg-card text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold"
              />
            </div>
            <div className="relative">
              <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-text" />
              <input
                type="date"
                value={expectedDeliveryRange.from}
                onChange={(e) => {
                  setExpectedDeliveryRange((prev) => ({ ...prev, from: e.target.value }));
                  setCurrentPage(1);
                }}
                placeholder="Expected Delivery From"
                className="w-full pl-10 pr-4 h-9 rounded-md border border-input-border bg-bg-card text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold"
              />
            </div>
            <div className="relative">
              <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-text" />
              <input
                type="date"
                value={expectedDeliveryRange.to}
                onChange={(e) => {
                  setExpectedDeliveryRange((prev) => ({ ...prev, to: e.target.value }));
                  setCurrentPage(1);
                }}
                placeholder="Expected Delivery To"
                className="w-full pl-10 pr-4 h-9 rounded-md border border-input-border bg-bg-card text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold"
              />
            </div>
          </div>

          {/* Reset & Sort */}
          <div className="flex flex-col gap-2 lg:flex-row lg:items-end lg:justify-between pt-2 border-t border-input-border">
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
                  setSortField("createdAt");
                  setSortDirection(sortField === "createdAt" && sortDirection === "asc" ? "desc" : "asc");
                }}
                className="h-8 px-3 text-xs flex-1"
              >
                Date {sortField === "createdAt" ? (sortDirection === "asc" ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />) : ""}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setSortField("totalAmount");
                  setSortDirection(sortField === "totalAmount" && sortDirection === "asc" ? "desc" : "asc");
                }}
                className="h-8 px-3 text-xs flex-1"
              >
                Amount {sortField === "totalAmount" ? (sortDirection === "asc" ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />) : ""}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setSortField("expectedDelivery");
                  setSortDirection(sortField === "expectedDelivery" && sortDirection === "asc" ? "desc" : "asc");
                }}
                className="h-8 px-3 text-xs flex-1"
              >
                Delivery {sortField === "expectedDelivery" ? (sortDirection === "asc" ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />) : ""}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setSortField("garmentType");
                  setSortDirection(sortField === "garmentType" && sortDirection === "asc" ? "desc" : "asc");
                }}
                className="h-8 px-3 text-xs flex-1"
              >
                Garment {sortField === "garmentType" ? (sortDirection === "asc" ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />) : ""}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {filtered.length === 0 && (
        <div className="flex flex-col items-center justify-center text-center py-12">
          <div className="w-16 h-16 rounded-full bg-bg-input flex items-center justify-center mb-4 text-muted-text">
            <Package className="h-8 w-8" />
          </div>
          <h3 className="text-lg font-semibold text-foreground mb-2">No Orders</h3>
          <p className="text-muted-text mb-6 max-w-sm">No orders found. Create your first order to get started.</p>
          <Button variant="navy" onClick={() => router.push("/orders/new")}>
            Create Order
          </Button>
        </div>
      )}

      {filtered.length > 0 && (
        <Card className="border-input-border shadow-sm">
          <CardHeader>
            <CardTitle>All Orders</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Order #</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead>Garment</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                    <TableHead className="text-center">Expected Delivery</TableHead>
                    <TableHead className="text-center">Order Status</TableHead>
                    <TableHead className="text-center">Payment</TableHead>
                    <TableHead className="text-center">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginated.map((o) => {
                    const customer = customers.find((c) => c.id === o.customerId);
                    const customerName = customer?.fullName || "Unknown";
                    const statusConfig = getOrderStatusConfig(o.status);
                    const paymentBadge = getPaymentStatusBadge(o.paymentStatus);
                    const daysRemaining = getDaysRemaining(o.expectedDelivery);
                    const isOverdueOrder = isOverdue(o.expectedDelivery);

                    return (
                      <TableRow key={o.id}>
                        <TableCell className="font-medium text-secondary-text">
                          <Link href={`/orders/${o.id}`} className="hover:text-accent-gold">
                            {o.orderNumber}
                          </Link>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <div className="w-6 h-6 rounded-full bg-bg-input flex items-center justify-center text-secondary-text text-xs font-medium">
                              {customerName.charAt(0)}
                            </div>
                            <span className="text-sm text-secondary-text">{customerName}</span>
                          </div>
                        </TableCell>
                        <TableCell className="text-sm text-secondary-text">{o.garmentType}</TableCell>
                        <TableCell className="text-right font-medium text-secondary-text">{formatCurrency(o.totalAmount)}</TableCell>
                        <TableCell className="text-center text-sm">
                          <div className={`font-medium ${isOverdueOrder ? "text-danger-500" : daysRemaining <= 7 ? "text-warning-700" : "text-success-500"}`}>
                            {isOverdueOrder ? "Overdue" : daysRemaining === 0 ? "Today" : `In ${daysRemaining} days`}
                          </div>
                          <div className="text-xs text-muted-text">{formatDate(o.expectedDelivery)}</div>
                        </TableCell>
                        <TableCell className="text-center">
                          <Badge variant={statusConfig.variant as any}>{statusConfig.label}</Badge>
                        </TableCell>
                        <TableCell className="text-center">
                          <Badge variant={paymentBadge.variant as any}>{paymentBadge.label}</Badge>
                        </TableCell>
                        <TableCell className="text-center">
                          <Link href={`/orders/${o.id}`}>
                            <Button size="sm" variant="outline" className="h-8 px-3 text-xs">
                              View
                            </Button>
                          </Link>
                        </TableCell>
                      </TableRow>
                    );
                  })}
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
    </DashboardShell>
  );
}




