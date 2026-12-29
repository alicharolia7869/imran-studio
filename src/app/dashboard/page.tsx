"use client";

import { DashboardShell } from "@/components/layout/dashboard-shell";
import { StatCard } from "@/components/dashboard/stat-card";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { reportService } from "@/services/report.service";
import { customerService } from "@/services/customer.service";
import { orderService } from "@/services/order.service";
import { paymentService } from "@/services/payment.service";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Users,
  ShoppingBag,
  CreditCard,
  Clock,
  CheckCircle2,
  UserPlus,
  Plus,
  Truck,
  Mail,
  ArrowRight,
  Calendar,
  Phone,
  FileText,
  RefreshCw,
  AlertCircle,
  Bell,
  AlertTriangle,
  DollarSign,
} from "lucide-react";
import {
  formatCurrency,
  formatDate,
  getDaysRemaining,
  isOverdue,
  getOrderStatusConfig,
  getPaymentStatusBadge,
} from "@/lib/utils";
import type { Customer, Order, Payment, PaymentStats } from "@/types";
import { toDateKey } from "@/lib/data-store";

const today = new Date();
const formattedDate = today.toLocaleDateString("en-IN", {
  weekday: "long",
  year: "numeric",
  month: "long",
  day: "numeric",
});

interface SmartAlert {
  id: string;
  type: "overdue_delivery" | "due_today" | "due_soon" | "ready_for_delivery" | "pending_payment" | "new_order" | "new_customer";
  title: string;
  message: string;
  priority: "urgent" | "high" | "medium" | "low";
  icon: React.ReactNode;
  actionLabel?: string;
  actionHref?: string;
  count: number;
}

function generateSmartAlerts(orders: Order[], customers: Customer[]): SmartAlert[] {
  const now = new Date();
  const alerts: SmartAlert[] = [];

  // 1. Overdue deliveries
  const overdueOrders = orders.filter(
    (o) => o.status !== "delivered" && o.status !== "cancelled" && isOverdue(o.expectedDelivery)
  );
  if (overdueOrders.length > 0) {
    alerts.push({
      id: "overdue_deliveries",
      type: "overdue_delivery",
      title: "Overdue Deliveries",
      message: `${overdueOrders.length} order${overdueOrders.length > 1 ? "s are" : " is"} past due date`,
      priority: "urgent",
      icon: <AlertTriangle className="h-5 w-5 text-danger-500" />,
      actionLabel: "View Overdue",
      actionHref: "/deliveries?filter=overdue",
      count: overdueOrders.length,
    });
  }

  // 2. Due today
  const dueTodayOrders = orders.filter(
    (o) => o.status !== "delivered" && o.status !== "cancelled" && getDaysRemaining(o.expectedDelivery) === 0
  );
  if (dueTodayOrders.length > 0) {
    alerts.push({
      id: "due_today",
      type: "due_today",
      title: "Deliveries Due Today",
      message: `${dueTodayOrders.length} order${dueTodayOrders.length > 1 ? "s are" : " is"} scheduled for delivery today`,
      priority: "high",
      icon: <Truck className="h-5 w-5 text-warning-700" />,
      actionLabel: "View Today's",
      actionHref: "/deliveries?filter=today",
      count: dueTodayOrders.length,
    });
  }

  // 3. Due soon (within 3 days)
  const dueSoonOrders = orders.filter(
    (o) =>
      o.status !== "delivered" &&
      o.status !== "cancelled" &&
      getDaysRemaining(o.expectedDelivery) > 0 &&
      getDaysRemaining(o.expectedDelivery) <= 3
  );
  if (dueSoonOrders.length > 0) {
    alerts.push({
      id: "due_soon",
      type: "due_soon",
      title: "Upcoming Deliveries",
      message: `${dueSoonOrders.length} order${dueSoonOrders.length > 1 ? "s due" : " due"} in 1-3 days`,
      priority: "medium",
      icon: <Clock className="h-5 w-5 text-accent-gold" />,
      actionLabel: "View Upcoming",
      actionHref: "/deliveries?filter=upcoming",
      count: dueSoonOrders.length,
    });
  }

  // 4. Ready for delivery
  const readyOrders = orders.filter((o) => o.status === "ready");
  if (readyOrders.length > 0) {
    alerts.push({
      id: "ready_for_delivery",
      type: "ready_for_delivery",
      title: "Orders Ready for Delivery",
      message: `${readyOrders.length} order${readyOrders.length > 1 ? "s are" : " is"} ready to be dispatched`,
      priority: "high",
      icon: <CheckCircle2 className="h-5 w-5 text-success-500" />,
      actionLabel: "View Ready",
      actionHref: "/deliveries?filter=ready",
      count: readyOrders.length,
    });
  }

  // 5. Pending payments (orders with outstanding balance)
  const pendingPaymentOrders = orders.filter(
    (o) => o.totalAmount > 0 && o.outstanding > 0 && o.status !== "cancelled"
  );
  const totalOutstanding = pendingPaymentOrders.reduce((sum, o) => sum + o.outstanding, 0);
  if (pendingPaymentOrders.length > 0) {
    alerts.push({
      id: "pending_payments",
      type: "pending_payment",
      title: "Pending Payments",
      message: `${pendingPaymentOrders.length} order${pendingPaymentOrders.length > 1 ? "s have" : " has"} â‚¹${totalOutstanding.toLocaleString()} outstanding`,
      priority: "high",
      icon: <DollarSign className="h-5 w-5 text-warning-700" />,
      actionLabel: "View Payments",
      actionHref: "/payments?status=partial",
      count: pendingPaymentOrders.length,
    });
  }

  // 6. New orders today
  const todayStr = toDateKey(now);
  const newOrdersToday = orders.filter((o) => toDateKey(o.createdAt) === todayStr);
  if (newOrdersToday.length > 0) {
    alerts.push({
      id: "new_orders_today",
      type: "new_order",
      title: "New Orders Today",
      message: `${newOrdersToday.length} new order${newOrdersToday.length > 1 ? "s created" : " created"} today`,
      priority: "low",
      icon: <ShoppingBag className="h-5 w-5 text-accent-gold" />,
      actionLabel: "View Orders",
      actionHref: "/orders",
      count: newOrdersToday.length,
    });
  }

  // 7. New customers today
  const newCustomersToday = customers.filter(
    (c) => toDateKey(c.createdAt) === todayStr && c.isActive !== false
  );
  if (newCustomersToday.length > 0) {
    alerts.push({
      id: "new_customers_today",
      type: "new_customer",
      title: "New Customers Today",
      message: `${newCustomersToday.length} new customer${newCustomersToday.length > 1 ? "s registered" : " registered"} today`,
      priority: "low",
      icon: <UserPlus className="h-5 w-5 text-success-500" />,
      actionLabel: "View Customers",
      actionHref: "/customers",
      count: newCustomersToday.length,
    });
  }

  // Sort by priority
  const priorityOrder = { urgent: 0, high: 1, medium: 2, low: 3 };
  return alerts.sort((a, b) => priorityOrder[a.priority] - priorityOrder[b.priority]);
}

export default function DashboardPage() {
  const [stats, setStats] = useState<Record<string, number> | null>(null);
  const [paymentStats, setPaymentStats] = useState<PaymentStats | null>(null);
  const [recentOrders, setRecentOrders] = useState<Order[]>([]);
  const [upcomingDeliveries, setUpcomingDeliveries] = useState<Order[]>([]);
  const [recentCustomers, setRecentCustomers] = useState<Customer[]>([]);
  const [ordersByStatus, setOrdersByStatus] = useState<{ status: string; count: number }[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [smartAlerts, setSmartAlerts] = useState<SmartAlert[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const router = useRouter();

  useEffect(() => {
    const load = async () => {
      try {
        const [s, ps, ro, ud, rc, obs, customerData, orderData, paymentData] = await Promise.all([
          reportService.getStats(),
          paymentService.getStats(),
          reportService.getRecentOrders(),
          reportService.getUpcomingDeliveries(),
          reportService.getRecentCustomers(),
          reportService.getOrdersByStatus(),
          customerService.list(),
          orderService.list(),
          paymentService.list(),
        ]);
        setStats(s);
        setPaymentStats(ps);
        setRecentOrders(ro);
        setUpcomingDeliveries(ud);
        setRecentCustomers(rc);
        setOrdersByStatus(obs);
        setCustomers(customerData);
        setOrders(orderData);
        setPayments(paymentData);
        setSmartAlerts(generateSmartAlerts(orderData, customerData));
        setError(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load dashboard data");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "urgent":
        return "bg-danger-10 border-danger-10 text-danger-500";
      case "high":
        return "bg-warning-10 border-warning-10 text-warning-700";
      case "medium":
        return "bg-accent-gold/10 border-accent-gold/30 text-accent-gold";
      case "low":
        return "bg-bg-input border-input-border text-secondary-text";
      default:
        return "bg-bg-input border-input-border text-secondary-text";
    }
  };

  const getPriorityIconBg = (priority: string) => {
    switch (priority) {
      case "urgent":
        return "bg-danger-10 text-danger-500";
      case "high":
        return "bg-warning-10 text-warning-700";
      case "medium":
        return "bg-accent-gold/10 text-accent-gold";
      case "low":
        return "bg-bg-input text-secondary-text";
      default:
        return "bg-bg-input text-secondary-text";
    }
  };

  if (loading) {
    return (
      <DashboardShell>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-6">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-32 rounded-xl bg-bg-secondary animate-pulse" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="h-64 rounded-xl bg-bg-secondary animate-pulse" />
          <div className="h-64 rounded-xl bg-bg-secondary animate-pulse" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="h-64 rounded-xl bg-bg-secondary animate-pulse" />
          <div className="h-64 rounded-xl bg-bg-secondary animate-pulse" />
        </div>
      </DashboardShell>
    );
  }

  if (error) {
    return (
      <DashboardShell>
        <div className="flex flex-col items-center justify-center h-full text-foreground">
          <div className="p-6 rounded-lg border border-danger-10 bg-danger-10 text-center">
            <AlertCircle className="h-8 w-8 text-danger-500 mx-auto mb-4" />
            <h2 className="text-xl font-bold text-foreground mb-2">Unable to Load Dashboard</h2>
            <p className="text-danger-500 mb-4">{error}</p>
            <Button
              variant="navy"
              onClick={() => window.location.reload()}
              className="flex items-center gap-2"
            >
              <RefreshCw className="h-4 w-4" /> Retry
            </Button>
          </div>
        </div>
      </DashboardShell>
    );
  }

  return (
    <DashboardShell>
      {/* ============ DASHBOARD HEADER ============ */}
      <div className="mb-8">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Calendar className="h-4 w-4 text-accent-gold" />
              <span className="text-sm text-secondary-text font-medium">{formattedDate}</span>
            </div>
            <h1 className="text-2xl font-bold text-foreground mb-1">Welcome to Imran Studio</h1>
            <p className="text-secondary-text text-sm">
              Manage your tailoring business â€” track orders, customers, deliveries, and payments from one place.
            </p>
          </div>
          <div className="flex gap-3">
            <Button variant="navy" onClick={() => router.push("/customers")} className="flex items-center gap-2">
              <UserPlus className="h-4 w-4" />
              Add Customer
            </Button>
            <Button variant="gold" onClick={() => router.push("/orders")} className="flex items-center gap-2">
              <Plus className="h-4 w-4" />
              Create New Order
            </Button>
            <Button variant="outline" onClick={() => router.push("/deliveries")} className="flex items-center gap-2">
              <Truck className="h-4 w-4" />
              View Deliveries
            </Button>
          </div>
        </div>
      </div>

      {/* ============ SMART BUSINESS ALERTS ============ */}
      {smartAlerts.length > 0 && (
        <div className="mb-6">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg font-semibold text-foreground flex items-center gap-2">
              <Bell className="h-5 w-5 text-accent-gold" />
              Smart Alerts
            </h2>
            <span className="text-sm text-muted-text">{smartAlerts.length} alert{smartAlerts.length !== 1 ? "s" : ""}</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
            {smartAlerts.map((alert) => (
              <Card
                key={alert.id}
                className={`border ${getPriorityColor(alert.priority)} hover:shadow-md transition-shadow cursor-pointer`}
                onClick={() => alert.actionHref && router.push(alert.actionHref)}
              >
                <CardContent className="p-4">
                  <div className="flex items-start gap-3">
                    <div className={`p-2 rounded-lg ${getPriorityIconBg(alert.priority)} flex-shrink-0`}>
                      {alert.icon}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-semibold text-sm truncate">{alert.title}</h3>
                        <Badge variant={alert.priority === "urgent" ? "red" : alert.priority === "high" ? "amber" : alert.priority === "medium" ? "blue" : "default"} className="text-xs">
                          {alert.priority.toUpperCase()}
                        </Badge>
                      </div>
                      <p className="text-muted-text text-sm">{alert.message}</p>
                      {alert.actionLabel && alert.actionHref && (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="mt-2 text-xs h-7 px-3"
                          onClick={(e) => {
                            e.stopPropagation();
                            router.push(alert.actionHref!);
                          }}
                        >
                          {alert.actionLabel} <ArrowRight className="ml-1 h-3 w-3" />
                        </Button>
                      )}
                    </div>
                    {alert.count > 1 && (
                      <div className="flex-shrink-0">
                        <span className="bg-accent-gold text-button-text text-xl font-bold px-3 py-1 rounded-lg">
                          {alert.count}
                        </span>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* ============ BUSINESS STATISTICS CARDS ============ */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 mb-8">
        <StatCard
          title="Total Customers"
          value={stats?.totalCustomers ?? 0}
          icon={<Users className="h-5 w-5" />}
          iconColor="navy"
        />
        <StatCard
          title="Total Orders"
          value={stats?.totalOrders ?? 0}
          icon={<ShoppingBag className="h-5 w-5" />}
          iconColor="blue"
        />
        <StatCard
          title="Total Order Value"
          value={formatCurrency(stats?.totalOrderValue ?? 0)}
          icon={<CreditCard className="h-5 w-5" />}
          iconColor="navy"
        />
        <StatCard
          title="Total Received"
          value={formatCurrency(stats?.totalReceived ?? 0)}
          change="Total payments received"
          changeType="positive"
          icon={<CreditCard className="h-5 w-5" />}
          iconColor="green"
        />
        <StatCard
          title="Pending Payments"
          value={formatCurrency(stats?.totalPending ?? 0)}
          change="Outstanding balance"
          changeType="negative"
          icon={<CreditCard className="h-5 w-5" />}
          iconColor="red"
        />
        <StatCard
          title="Received Today"
          value={formatCurrency(stats?.receivedToday ?? 0)}
          change="Payments received today"
          changeType="neutral"
          icon={<Calendar className="h-5 w-5" />}
          iconColor="gold"
        />
        <StatCard
          title="Received This Month"
          value={formatCurrency(paymentStats?.receivedThisMonth ?? 0)}
          change="Payments received this month"
          changeType="positive"
          icon={<Calendar className="h-5 w-5" />}
          iconColor="green"
        />
        <StatCard
          title="Fully Paid Orders"
          value={stats?.fullyPaidOrders ?? 0}
          change="Orders fully paid"
          changeType="positive"
          icon={<CheckCircle2 className="h-5 w-5" />}
          iconColor="green"
        />
        <StatCard
          title="Partially Paid Orders"
          value={stats?.partiallyPaidOrders ?? 0}
          change="Orders with outstanding balance"
          changeType="neutral"
          icon={<Clock className="h-5 w-5" />}
          iconColor="gold"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
        {/* ============ RECENT ORDERS ============ */}
        <div className="lg:col-span-2">
          <Card className="border-input-border shadow-sm">
            <CardHeader>
              <CardTitle>Recent Orders</CardTitle>
              <CardDescription className="text-muted-text">
                Latest tailoring orders across all customers
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Order ID</TableHead>
                      <TableHead>Customer</TableHead>
                      <TableHead>Clothing Type</TableHead>
                      <TableHead className="text-center">Order Date</TableHead>
                      <TableHead className="text-center">Expected Delivery</TableHead>
                      <TableHead className="text-center">Order Status</TableHead>
                      <TableHead className="text-center">Payment</TableHead>
                      <TableHead className="text-right">Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {recentOrders.map((order) => {
                      const statusConfig = getOrderStatusConfig(order.status);
                      const customer = customers.find((c) => c.id === order.customerId);
                      const customerName = customer?.fullName || "Unknown Customer";
                      const orderPayments = payments.filter((p) => p.orderId === order.id);
                      const totalPaid = orderPayments.reduce((sum, p) => sum + p.amount, 0);
                      const paymentStatus =
                        totalPaid === 0
                          ? "unpaid"
                          : totalPaid >= order.totalAmount
                          ? "paid"
                          : "partial";
                      const paymentBadge = getPaymentStatusBadge(paymentStatus);

                      return (
                        <TableRow key={order.id}>
                          <TableCell className="font-medium text-secondary-text">
                            {order.orderNumber}
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <div className="w-6 h-6 rounded-full bg-bg-input flex items-center justify-center text-secondary-text text-xs font-medium">
                                {customerName.charAt(0)}
                              </div>
                              <span className="text-sm text-secondary-text">{customerName}</span>
                            </div>
                          </TableCell>
                          <TableCell className="text-sm text-secondary-text">
                            {order.garmentType}
                          </TableCell>
                          <TableCell className="text-center text-sm text-muted-text">
                            {formatDate(order.createdAt)}
                          </TableCell>
                          <TableCell className="text-center">
                            <span
                              className={`text-sm font-medium ${
                                isOverdue(order.expectedDelivery)
                                  ? "text-danger-500"
                                  : getDaysRemaining(order.expectedDelivery) <= 7
                                  ? "text-warning-700"
                                  : "text-success-500"
                              }`}
                            >
                              {isOverdue(order.expectedDelivery)
                                ? "Overdue"
                                : getDaysRemaining(order.expectedDelivery) === 0
                                ? "Today"
                                : `In ${getDaysRemaining(order.expectedDelivery)} days`}
                            </span>
                          </TableCell>
                          <TableCell className="text-center">
                            <Badge variant={statusConfig.variant}>
                              {statusConfig.label}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-center">
                            <Badge variant={paymentBadge.variant}>
                              {paymentBadge.label}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            <Button size="sm" variant="outline" className="h-8 px-3 text-xs">
                              View
                            </Button>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
              <CardFooter className="border-t-0 p-4">
                <Button variant="outline" className="w-full text-sm">
                  View All Orders <ArrowRight className="ml-2 h-3 w-3" />
                </Button>
              </CardFooter>
            </CardContent>
          </Card>
        </div>

        {/* ============ UPCOMING DELIVERIES ============ */}
        <div>
          <Card className="border-input-border shadow-sm">
            <CardHeader>
              <CardTitle>Upcoming Deliveries</CardTitle>
              <CardDescription className="text-muted-text">
                Orders scheduled for delivery in the coming days
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <div className="divide-y divide-input-border">
                {upcomingDeliveries.map((delivery) => {
                  const customer = customers.find((c) => c.id === delivery.customerId);
                  const customerName = customer?.fullName || "Unknown Customer";
                  const daysRemaining = getDaysRemaining(delivery.expectedDelivery);
                  const overdue = isOverdue(delivery.expectedDelivery);

                  return (
                    <div
                      key={delivery.id}
                      className="p-4 flex items-center justify-between hover:bg-bg-input transition-colors cursor-pointer"
                    >
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-medium text-secondary-text text-sm">
                            {customerName}
                          </span>
                          <span className="text-xs text-muted-text">
                            {delivery.orderNumber}
                          </span>
                        </div>
                          <div className="text-xs text-muted-text mb-1">
                            {delivery.garmentType}
                          </div>
                        <div className="flex items-center gap-1">
                          <span className="text-xs font-medium">
                            {overdue
                              ? "Overdue"
                              : daysRemaining === 0
                              ? "Today"
                              : `In ${daysRemaining} days`}
                          </span>
                          {overdue && (
                            <Badge variant="red" className="text-[10px] px-1.5 py-0.5">
                              Overdue
                            </Badge>
                          )}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-sm font-medium text-foreground">
                          {formatDate(delivery.expectedDelivery)}
                        </div>
                        <div
                          className={`text-xs font-medium ${
                            overdue
                              ? "text-danger-500"
                              : daysRemaining <= 7
                              ? "text-warning-700"
                              : "text-success-500"
                          }`}
                        >
                          {overdue ? "Delayed" : daysRemaining === 0 ? "Due Today" : "On Track"}
                        </div>
                      </div>
                    </div>
                  );
                })}
                {upcomingDeliveries.length === 0 && (
                  <div className="p-6 text-center text-muted-text">
                    <p>No upcoming deliveries scheduled.</p>
                  </div>
                )}
              </div>
              <CardFooter className="border-t-0 p-4">
                <Button variant="outline" className="w-full text-sm">
                  Manage Deliveries <ArrowRight className="ml-2 h-3 w-3" />
                </Button>
              </CardFooter>
            </CardContent>
          </Card>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-6">
        {/* ============ RECENT CUSTOMERS ============ */}
        <div>
          <Card className="border-input-border shadow-sm">
            <CardHeader>
              <CardTitle>Recent Customers</CardTitle>
              <CardDescription className="text-muted-text">
                Newly registered customers at Imran Studio
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <div className="divide-y divide-input-border">
                {recentCustomers.map((customer) => {
                  const customerOrders = orders.filter((o) => o.customerId === customer.id);
                  return (
                    <div key={customer.id} className="p-4 flex items-center justify-between hover:bg-bg-input transition-colors">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-bg-input flex items-center justify-center text-secondary-text font-medium">
                          {customer.fullName.charAt(0)}
                        </div>
                        <div>
                          <div className="text-sm font-medium text-secondary-text">
                            {customer.fullName}
                          </div>
                          <div className="text-sm text-secondary-text flex items-center gap-1">
                            <Phone className="h-3 w-3" />
                            {customer.phone}
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-sm font-medium text-secondary-text">
                          {customerOrders.length} orders
                        </div>
                          <div className="text-xs text-muted-text">
                            {formatDate(customer.createdAt)}
                          </div>
                      </div>
                    </div>
                  );
                })}
                {recentCustomers.length === 0 && (
                  <div className="p-6 text-center text-muted-text">
                    <p>No recent customers.</p>
                  </div>
                )}
              </div>
              <CardFooter className="border-t-0 p-4">
                <Button variant="outline" className="w-full text-sm">
                  View All Customers <ArrowRight className="ml-2 h-3 w-3" />
                </Button>
              </CardFooter>
            </CardContent>
          </Card>
        </div>

        {/* ============ ORDER STATUS OVERVIEW ============ */}
        <div>
          <Card className="border-input-border shadow-sm">
            <CardHeader>
              <CardTitle>Order Status Overview</CardTitle>
              <CardDescription className="text-muted-text">
                Visual breakdown of orders by production stage
              </CardDescription>
            </CardHeader>
            <CardContent className="p-4">
              <div className="space-y-4">
                {ordersByStatus.map((item) => {
                  const config = getOrderStatusConfig(item.status);
                  const total = stats?.totalOrders || 1;
                  const percentage = ((item.count / total) * 100).toFixed(0);

                  return (
                    <div key={item.status} className="group">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-sm font-medium text-secondary-text">
                          {config.label}
                        </span>
                        <span className="text-sm font-medium text-foreground">
                          {item.count}
                        </span>
                      </div>
                      <div className="w-full bg-bg-input rounded-full h-2">
                        <div
                          className={`h-2 rounded-full transition-all duration-500 ${config.color.replace("text-", "bg-")}`}
                          style={{ width: `${percentage}%` }}
                        ></div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* ============ QUICK ACTIONS ============ */}
      <div className="mt-8">
        <Card className="border-input-border shadow-sm">
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
              <CardDescription className="text-muted-text">
                Common tasks for managing your tailoring studio
              </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 p-6">
              <Button
                variant="outline"
                onClick={() => router.push("/customers")}
                className="w-full flex items-center justify-center gap-3 py-4 text-left"
              >
                <UserPlus className="h-5 w-5 text-secondary-text" />
                <div>
                  <div className="text-sm font-medium text-foreground">Add Customer</div>
                  <div className="text-xs text-muted-text">Register new client</div>
                </div>
              </Button>
              <Button
                variant="outline"
                onClick={() => router.push("/measurements")}
                className="w-full flex items-center justify-center gap-3 py-4 text-left"
              >
                <Mail className="h-5 w-5 text-secondary-text" />
                <div>
                  <div className="text-sm font-medium text-foreground">Add Measurements</div>
                  <div className="text-xs text-muted-text">Record body measurements</div>
                </div>
              </Button>
              <Button
                variant="outline"
                onClick={() => router.push("/orders")}
                className="w-full flex items-center justify-center gap-3 py-4 text-left"
              >
                <ShoppingBag className="h-5 w-5 text-secondary-text" />
                <div>
                  <div className="text-sm font-medium text-foreground">Create Order</div>
                  <div className="text-xs text-muted-text">New tailoring order</div>
                </div>
              </Button>
              <Button
                variant="outline"
                onClick={() => router.push("/deliveries")}
                className="w-full flex items-center justify-center gap-3 py-4 text-left"
              >
                <Truck className="h-5 w-5 text-secondary-text" />
                <div>
                  <div className="text-sm font-medium text-foreground">Manage Deliveries</div>
                  <div className="text-xs text-muted-text">Track delivery status</div>
                </div>
              </Button>
              <Button
                variant="outline"
                onClick={() => router.push("/payments")}
                className="w-full flex items-center justify-center gap-3 py-4 text-left"
              >
                <CreditCard className="h-5 w-5 text-secondary-text" />
                <div>
                  <div className="text-sm font-medium text-foreground">View Payments</div>
                  <div className="text-xs text-muted-text">Record & track payments</div>
                </div>
              </Button>
              <Button
                variant="outline"
                onClick={() => router.push("/reports")}
                className="w-full flex items-center justify-center gap-3 py-4 text-left"
              >
                <FileText className="h-5 w-5 text-secondary-text" />
                <div>
                  <div className="text-sm font-medium text-foreground">View Reports</div>
                  <div className="text-xs text-muted-text">Analytics & insights</div>
                </div>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardShell>
  );
}




