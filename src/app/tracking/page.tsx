"use client";

import * as React from "react";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { Search, Ship, Clock, CheckCircle2, AlertCircle, ArrowRight, Truck } from "lucide-react";
import { cn, formatCurrency, formatDate, getDaysRemaining, getOrderStatusConfig, getPaymentStatusBadge, isOverdue } from "@/lib/utils";
import { orderService } from "@/services/order.service";
import { customerService } from "@/services/customer.service";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import type { Customer, Order } from "@/types";

const PROGRESS: Record<string, number> = {
  draft: 10,
  confirmed: 30,
  in_progress: 55,
  ready: 85,
  delivered: 100,
  cancelled: 0,
};

const STAGE_LABEL: Record<string, string> = {
  draft: "Order drafted - details pending",
  confirmed: "Order confirmed - fabric and cutting",
  in_progress: "Cutting and stitching in progress",
  ready: "Ready for delivery",
  delivered: "Delivered to customer",
  cancelled: "Order cancelled",
};

const STAGE_COLOR: Record<string, string> = {
  draft: "bg-muted-text",
  confirmed: "bg-accent-gold/100",
  in_progress: "bg-accent-gold/100",
  ready: "bg-accent-gold",
  delivered: "bg-success-100",
  cancelled: "bg-danger-10",
};

type Filter = "active" | "ready" | "delivered" | "all";

export default function TrackingPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("active");

  useEffect(() => {
    const load = async () => {
      const [orderData, customerData] = await Promise.all([
        orderService.list(),
        customerService.list(),
      ]);
      setOrders(orderData);
      setCustomers(customerData);

      const params = new URLSearchParams(window.location.search);
      const query = params.get("q") || params.get("order");
      if (query) setSearch(query);
      setLoading(false);
    };
    load();
  }, []);

  const customerMap = useMemo(
    () => new Map(customers.map((customer) => [customer.id, customer])),
    [customers]
  );

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return orders
      .filter((order) => {
        if (filter === "active" && (order.status === "delivered" || order.status === "cancelled")) {
          return false;
        }
        if (filter === "ready" && order.status !== "ready") return false;
        if (filter === "delivered" && order.status !== "delivered") return false;
        if (!query) return true;
        const customer = customerMap.get(order.customerId);
        return (
          order.orderNumber.toLowerCase().includes(query) ||
          order.garmentType.toLowerCase().includes(query) ||
          (customer?.fullName.toLowerCase().includes(query) ?? false) ||
          (customer?.phone.includes(query) ?? false)
        );
      })
      .sort((a, b) => {
        const aDelivered = a.status === "delivered" || a.status === "cancelled";
        const bDelivered = b.status === "delivered" || b.status === "cancelled";
        if (aDelivered !== bDelivered) return aDelivered ? 1 : -1;
        return new Date(a.expectedDelivery).getTime() - new Date(b.expectedDelivery).getTime();
      });
  }, [orders, customerMap, search, filter]);

  if (loading) {
    return (
      <DashboardShell>
        <div className="flex flex-col items-center justify-center h-64">
          <div className="animate-pulse rounded-full h-10 w-10 bg-bg-secondary mb-2" />
          <p className="text-sm text-muted-text">Loading tracking data...</p>
        </div>
      </DashboardShell>
    );
  }

  const counts = {
    active: orders.filter((order) => order.status !== "delivered" && order.status !== "cancelled").length,
    ready: orders.filter((order) => order.status === "ready").length,
    delivered: orders.filter((order) => order.status === "delivered").length,
    all: orders.length,
  };

  return (
    <DashboardShell>
      <div className="mb-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Order Tracking</h1>
            <p className="text-secondary-text text-sm">Track stitching progress and delivery status for every order</p>
          </div>
          <div className="relative w-full md:w-80">
            <Search className="absolute left-3 top-3 h-4 w-4 text-muted-text" />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search order, customer or phone..."
              className="pl-10"
            />
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 mb-4">
        {([
          { key: "active", label: "Active", icon: <Clock className="h-3 w-3" /> },
          { key: "ready", label: "Ready", icon: <Ship className="h-3 w-3" /> },
          { key: "delivered", label: "Delivered", icon: <CheckCircle2 className="h-3 w-3" /> },
          { key: "all", label: "All", icon: <Truck className="h-3 w-3" /> },
        ] as Array<{ key: Filter; label: string; icon: React.ReactNode }>).map(({ key, label, icon }) => (
          <button
            key={key}
            onClick={() => setFilter(key)}
            className={cn(
              "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors",
              filter === key ? "bg-accent-gold text-button-text shadow-sm" : "bg-bg-card text-secondary-text border border-input-border hover:bg-bg-input"
            )}
          >
            {icon}
            {label}
            <span
              className={cn(
                "px-1.5 py-0.5 rounded-full text-xs",
                filter === key ? "bg-bg-card/20 text-button-text" : "bg-bg-input text-secondary-text"
              )}
            >
              {counts[key]}
            </span>
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Ship className="h-8 w-8" />}
          title="No Orders to Track"
          description={
            orders.length === 0
              ? "Create an order to start tracking its stitching progress."
              : "No orders match the current search or filter."
          }
          action={
            orders.length === 0 ? (
              <Link href="/orders/new">
                <Button variant="navy" className="mt-4">Create Order</Button>
              </Link>
            ) : (
              <Button
                variant="outline"
                className="mt-4"
                onClick={() => {
                  setSearch("");
                  setFilter("all");
                }}
              >
                Clear Filters
              </Button>
            )
          }
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((order) => {
            const customer = customerMap.get(order.customerId);
            const progress = PROGRESS[order.status] ?? 0;
            const statusConfig = getOrderStatusConfig(order.status);
            const paymentBadge = getPaymentStatusBadge(order.paymentStatus);
            const overdue = order.status !== "delivered" && order.status !== "cancelled" && isOverdue(order.expectedDelivery);
            const daysRemaining = getDaysRemaining(order.expectedDelivery);

            return (
              <Card key={order.id} className="border-input-border shadow-sm hover:shadow-md transition-shadow">
                <CardContent className="p-4 md:p-5">
                  <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-3 mb-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Link href={`/tracking/${order.id}`} className="font-bold text-accent-gold hover:text-accent-gold">
                          {order.orderNumber}
                        </Link>
                        <Badge variant={statusConfig.variant as any}>{statusConfig.label}</Badge>
                        <Badge variant={paymentBadge.variant as any}>{paymentBadge.label}</Badge>
                        {overdue && (
                          <Badge variant="red">
                            <AlertCircle className="h-3 w-3 mr-1" /> Overdue
                          </Badge>
                        )}
                      </div>
                      <div className="text-sm text-muted-text mt-1">
                        {customer?.fullName || "Unknown customer"} Â· {order.garmentType}
                      </div>
                    </div>
                    <div className="text-left md:text-right text-sm">
                      <div className={cn("font-medium", overdue ? "text-danger-500" : "text-secondary-text")}>
                        {order.status === "delivered"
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

                  <div className="w-full bg-bg-secondary rounded-full h-2 mb-2">
                    <div
                      className={cn("h-2 rounded-full transition-all duration-500", STAGE_COLOR[order.status])}
                      style={{ width: `${progress}%` }}
                    />
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-sm text-secondary-text">
                    <span>{STAGE_LABEL[order.status]}</span>
                    <div className="flex items-center gap-3">
                      <span className="text-xs text-muted-text">{formatCurrency(order.outstanding)} balance</span>
                      <Link href={`/tracking/${order.id}`}>
                        <Button size="sm" variant="outline" className="h-8 px-3">
                          Track <ArrowRight className="h-3 w-3 ml-1" />
                        </Button>
                      </Link>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </DashboardShell>
  );
}




