"use client";

import type { ReactNode } from "react";
import {
  AlertCircle,
  BarChart3,
  CheckCircle2,
  Clock,
  Download,
  PackageCheck,
  Repeat2,
  ShoppingBag,
  Truck,
  Wallet,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  cn,
  formatCurrency,
  formatDate,
  getOrderStatusConfig,
  getPaymentStatusBadge,
} from "@/lib/utils";
import { formatShortDate, type ReportPayload, type SalesGranularity } from "@/lib/report-analytics";
import { RevenueChart } from "@/components/reports/report-charts";

const GRANULARITY_OPTIONS: Array<{ value: SalesGranularity; label: string }> = [
  { value: "daily", label: "Daily" },
  { value: "weekly", label: "Weekly" },
  { value: "monthly", label: "Monthly" },
  { value: "yearly", label: "Yearly" },
];

const DELIVERY_STATUS_CONFIG: Record<string, { label: string; className: string }> = {
  on_time: { label: "On time", className: "border-success-10 bg-success-10 text-success-500" },
  delayed: { label: "Delayed", className: "border-danger-10 bg-danger-10 text-danger-500" },
  overdue: { label: "Overdue", className: "border-warning-100 bg-warning-50 text-warning-700" },
  upcoming: { label: "Upcoming", className: "border-input-border bg-accent-gold/10 text-secondary-text" },
};

const METHOD_LABELS: Record<string, string> = {
  cash: "Cash",
  upi: "UPI",
  card: "Card",
  bank: "Bank Transfer",
  online: "Online",
};

function methodLabel(method: string): string {
  return METHOD_LABELS[method] || method;
}

function SectionHeader({
  title,
  description,
  onExport,
  children,
}: {
  title: string;
  description: string;
  onExport: () => void;
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
      <div>
        <h2 className="text-lg font-semibold text-foreground">{title}</h2>
        <p className="text-sm text-muted-text">{description}</p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {children}
        <Button variant="outline" size="sm" onClick={onExport} className="gap-2">
          <Download className="h-3.5 w-3.5" />
          Export CSV
        </Button>
      </div>
    </div>
  );
}

type MetricTone = "navy" | "gold" | "green" | "red" | "blue" | "gray";

const METRIC_TONE: Record<MetricTone, string> = {
  navy: "border-input-border bg-accent-gold/10/60 text-foreground",
  gold: "border-accent-gold/30 bg-accent-gold/10/70 text-accent-gold",
  green: "border-success-10 bg-success-10/70 text-success-500",
  red: "border-danger-10 bg-danger-10/70 text-danger-500",
  blue: "border-accent-gold/30 bg-accent-gold/10/70 text-foreground",
  gray: "border-input-border bg-bg-input text-foreground",
};

function MetricTile({
  label,
  value,
  hint,
  tone = "navy",
}: {
  label: string;
  value: string | number;
  hint?: string;
  tone?: MetricTone;
}) {
  return (
    <div className={cn("rounded-xl border px-4 py-3", METRIC_TONE[tone])}>
      <p className="text-[11px] font-semibold uppercase tracking-[0.07em] text-muted-text">{label}</p>
      <p className="mt-1 text-xl font-bold">{value}</p>
      {hint && <p className="mt-0.5 text-[11px] text-muted-text">{hint}</p>}
    </div>
  );
}

function OrderStatusBadge({ status }: { status: string }) {
  const config = getOrderStatusConfig(status);
  return (
    <Badge variant="outline" className={cn("whitespace-nowrap", config.variant)}>
      {config.label}
    </Badge>
  );
}

function PaymentStatusBadge({ status }: { status: string }) {
  const config = getPaymentStatusBadge(status);
  return (
    <Badge variant="outline" className={cn("whitespace-nowrap", config.variant)}>
      {config.label}
    </Badge>
  );
}

function DeliveryStatusBadge({ status }: { status: string }) {
  const config = DELIVERY_STATUS_CONFIG[status] || DELIVERY_STATUS_CONFIG.upcoming;
  return (
    <Badge variant="outline" className={cn("whitespace-nowrap", config.className)}>
      {config.label}
    </Badge>
  );
}

function EmptyRow({ colSpan, message }: { colSpan: number; message: string }) {
  return (
    <TableRow>
      <TableCell colSpan={colSpan} className="py-8 text-center text-sm text-muted-text">
        {message}
      </TableCell>
    </TableRow>
  );
}

function DataNote({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-lg border border-accent-gold/30 bg-accent-gold/10/60 px-3 py-2 text-xs leading-5 text-accent-gold">
      {children}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Sales
// ---------------------------------------------------------------------------

export function SalesReportSection({
  report,
  granularity,
  onGranularityChange,
  onExport,
}: {
  report: ReportPayload;
  granularity: SalesGranularity;
  onGranularityChange: (granularity: SalesGranularity) => void;
  onExport: () => void;
}) {
  const buckets = report.sales[granularity];
  const granularityLabel =
    GRANULARITY_OPTIONS.find((option) => option.value === granularity)?.label || "Monthly";

  return (
    <div className="space-y-5">
      <SectionHeader
        title="Sales Report"
        description="Daily, weekly, monthly and yearly order value, payments received and outstanding balance."
        onExport={onExport}
      >
        <div className="inline-flex rounded-lg border border-input-border bg-bg-card p-1">
          {GRANULARITY_OPTIONS.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => onGranularityChange(option.value)}
              className={cn(
                "rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
                granularity === option.value
                  ? "bg-accent-gold text-button-text"
                  : "text-secondary-text hover:bg-bg-input"
              )}
            >
              {option.label}
            </button>
          ))}
        </div>
      </SectionHeader>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <MetricTile
          label="Total Order Value"
          value={formatCurrency(report.sales.totalOrderValue)}
          hint="Orders booked in period"
          tone="navy"
        />
        <MetricTile
          label="Amount Received"
          value={formatCurrency(report.sales.amountReceived)}
          hint="Payments collected in period"
          tone="green"
        />
        <MetricTile
          label="Outstanding Balance"
          value={formatCurrency(report.sales.outstandingBalance)}
          hint="Against period orders"
          tone="red"
        />
        <MetricTile
          label="Orders / Payments"
          value={`${report.sales.orderCount} / ${report.sales.paymentCount}`}
          hint={`${granularityLabel} breakdown below`}
          tone="gold"
        />
      </div>

      <RevenueChart
        data={buckets}
        granularity={granularity}
        title={`${granularityLabel} Revenue & Collections`}
        description="Order value booked versus payments received in each bucket."
      />

      <Card className="border-input-border shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="text-base">{granularityLabel} breakdown</CardTitle>
          <CardDescription>
            {report.sales.orderCount} order{report.sales.orderCount === 1 ? "" : "s"} and{" "}
            {report.sales.paymentCount} payment{report.sales.paymentCount === 1 ? "" : "s"} in{" "}
            {report.rangeLabel}.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Period</TableHead>
                <TableHead className="text-right">Order Value</TableHead>
                <TableHead className="text-right">Amount Received</TableHead>
                <TableHead className="text-right">Outstanding</TableHead>
                <TableHead className="text-center">Orders</TableHead>
                <TableHead className="text-center">Payments</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {buckets.length === 0 && <EmptyRow colSpan={6} message="No periods in this range." />}
              {buckets.map((bucket) => (
                <TableRow key={bucket.key}>
                  <TableCell className="font-medium text-secondary-text">{bucket.label}</TableCell>
                  <TableCell className="text-right font-medium">
                    {formatCurrency(bucket.orderValue)}
                  </TableCell>
                  <TableCell className="text-right text-success-500">
                    {formatCurrency(bucket.received)}
                  </TableCell>
                  <TableCell className="text-right text-danger-500">
                    {formatCurrency(bucket.outstanding)}
                  </TableCell>
                  <TableCell className="text-center">{bucket.orderCount}</TableCell>
                  <TableCell className="text-center">{bucket.paymentCount}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <DataNote>
        Outstanding is calculated against the orders booked in each bucket, while Amount Received is
        cash collected in that bucket. A payment may therefore relate to an order booked in a
        different period.
      </DataNote>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Orders
// ---------------------------------------------------------------------------

export function OrdersReportSection({
  report,
  onExport,
}: {
  report: ReportPayload;
  onExport: () => void;
}) {
  return (
    <div className="space-y-5">
      <SectionHeader
        title="Order Report"
        description="Order volume, garment mix, production status and payment position for the selected period."
        onExport={onExport}
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <MetricTile label="Total Orders" value={report.orders.totalOrders} tone="navy" />
        <MetricTile
          label="Completed"
          value={report.orders.completedOrders}
          hint={`${report.orders.completionRate}% of non-cancelled`}
          tone="green"
        />
        <MetricTile label="Active" value={report.orders.activeOrders} tone="gold" />
        <MetricTile label="Cancelled" value={report.orders.cancelledOrders} tone="red" />
        <MetricTile
          label="Average Order Value"
          value={formatCurrency(report.orders.averageOrderValue)}
          tone="blue"
        />
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card className="border-input-border shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Orders by Status</CardTitle>
            <CardDescription>Every order booked in the selected period.</CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-center">Orders</TableHead>
                  <TableHead className="text-center">Share</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {report.orders.ordersByStatus.map((row) => (
                  <TableRow key={row.status}>
                    <TableCell>
                      <OrderStatusBadge status={row.status} />
                    </TableCell>
                    <TableCell className="text-center font-medium">{row.count}</TableCell>
                    <TableCell className="text-center text-muted-text">{row.share}%</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card className="border-input-border shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Orders by Garment Type</CardTitle>
            <CardDescription>Non-cancelled orders, ranked by frequency.</CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Garment</TableHead>
                  <TableHead className="text-center">Orders</TableHead>
                  <TableHead className="text-center">Share</TableHead>
                  <TableHead className="text-right">Order Value</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {report.orders.ordersByGarment.length === 0 && (
                  <EmptyRow colSpan={4} message="No non-cancelled orders in the selected period." />
                )}
                {report.orders.ordersByGarment.map((row) => (
                  <TableRow key={row.garmentType}>
                    <TableCell className="font-medium text-secondary-text">{row.garmentType}</TableCell>
                    <TableCell className="text-center">{row.count}</TableCell>
                    <TableCell className="text-center text-muted-text">{row.share}%</TableCell>
                    <TableCell className="text-right">{formatCurrency(row.revenue)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>

      <Card className="border-input-border shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Most Frequently Ordered Garments</CardTitle>
          <CardDescription>Top five garments by order count in the selected period.</CardDescription>
        </CardHeader>
        <CardContent>
          {report.orders.mostOrderedGarments.length > 0 ? (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-5">
              {report.orders.mostOrderedGarments.map((garment, index) => (
                <div
                  key={garment.garmentType}
                  className="rounded-xl border border-input-border bg-gradient-to-b from-bg-card to-bg-input p-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-accent-gold text-xs font-bold text-button-text">
                      #{index + 1}
                    </span>
                    <span className="text-xs font-medium text-accent-gold">{garment.share}%</span>
                  </div>
                  <p className="mt-2 truncate text-sm font-semibold text-foreground">
                    {garment.garmentType}
                  </p>
                  <p className="mt-0.5 text-xs text-muted-text">
                    {garment.count} order{garment.count === 1 ? "" : "s"} &middot;{" "}
                    {formatCurrency(garment.revenue)}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState
              icon={<ShoppingBag className="h-7 w-7" />}
              title="No garment orders"
              description="No non-cancelled orders were recorded in the selected period."
              className="p-6"
            />
          )}
        </CardContent>
      </Card>

      <Card className="border-input-border shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Orders in Period</CardTitle>
          <CardDescription>
            {report.orders.totalOrders} order{report.orders.totalOrders === 1 ? "" : "s"} booked
            between {report.rangeLabel}.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Order #</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Garment</TableHead>
                <TableHead className="text-center">Status</TableHead>
                <TableHead className="text-right">Order Value</TableHead>
                <TableHead className="text-right">Paid</TableHead>
                <TableHead className="text-right">Outstanding</TableHead>
                <TableHead className="text-center">Payment</TableHead>
                <TableHead className="text-center">Order Date</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {report.orders.orderRows.length === 0 && (
                <EmptyRow colSpan={9} message="No orders booked in the selected period." />
              )}
              {report.orders.orderRows.map((row) => (
                <TableRow key={row.id}>
                  <TableCell className="font-medium text-secondary-text">{row.orderNumber}</TableCell>
                  <TableCell>{row.customerName}</TableCell>
                  <TableCell className="text-sm">{row.garmentType}</TableCell>
                  <TableCell className="text-center">
                    <OrderStatusBadge status={row.status} />
                  </TableCell>
                  <TableCell className="text-right">{formatCurrency(row.totalAmount)}</TableCell>
                  <TableCell className="text-right text-success-500">
                    {formatCurrency(row.totalPaid)}
                  </TableCell>
                  <TableCell className="text-right text-danger-500">
                    {formatCurrency(row.outstanding)}
                  </TableCell>
                  <TableCell className="text-center">
                    <PaymentStatusBadge status={row.paymentStatus} />
                  </TableCell>
                  <TableCell className="text-center text-sm text-muted-text">
                    {formatDate(row.createdAt)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Customers
// ---------------------------------------------------------------------------

export function CustomersReportSection({
  report,
  onExport,
}: {
  report: ReportPayload;
  onExport: () => void;
}) {
  return (
    <div className="space-y-5">
      <SectionHeader
        title="Customer Report"
        description="Customer registrations, order activity, repeat business and order history for the selected period."
        onExport={onExport}
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <MetricTile
          label="Total Customers"
          value={report.customers.totalCustomers}
          hint="All active customers"
          tone="navy"
        />
        <MetricTile
          label="Newly Registered"
          value={report.customers.newCustomers}
          hint="In selected period"
          tone="green"
        />
        <MetricTile
          label="With Active Orders"
          value={report.customers.customersWithActiveOrders}
          tone="gold"
        />
        <MetricTile
          label="With Completed Orders"
          value={report.customers.customersWithCompletedOrders}
          tone="blue"
        />
        <MetricTile
          label="Repeat Customers"
          value={report.customers.repeatCustomers}
          hint={`${report.customers.repeatRate}% of customers with orders`}
          tone="green"
        />
      </div>

      <Card className="border-input-border shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Customer Order History</CardTitle>
          <CardDescription>
            Customers with at least one order booked in the selected period.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Customer</TableHead>
                <TableHead>Phone</TableHead>
                <TableHead>City</TableHead>
                <TableHead className="text-center">Orders</TableHead>
                <TableHead className="text-center">Completed</TableHead>
                <TableHead className="text-center">Active</TableHead>
                <TableHead className="text-right">Spent</TableHead>
                <TableHead className="text-right">Outstanding</TableHead>
                <TableHead className="text-center">Last Order</TableHead>
                <TableHead className="text-center">Repeat</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {report.customers.customerHistory.length === 0 && (
                <EmptyRow colSpan={10} message="No customer orders in the selected period." />
              )}
              {report.customers.customerHistory.map((row) => (
                <TableRow key={row.id}>
                  <TableCell className="font-medium text-secondary-text">{row.name}</TableCell>
                  <TableCell className="text-sm">{row.phone}</TableCell>
                  <TableCell className="text-sm text-muted-text">{row.city || "â€”"}</TableCell>
                  <TableCell className="text-center">{row.orders}</TableCell>
                  <TableCell className="text-center text-success-500">
                    {row.completedOrders}
                  </TableCell>
                  <TableCell className="text-center text-accent-gold">{row.activeOrders}</TableCell>
                  <TableCell className="text-right font-medium">
                    {formatCurrency(row.spent)}
                  </TableCell>
                  <TableCell className="text-right text-danger-500">
                    {formatCurrency(row.outstanding)}
                  </TableCell>
                  <TableCell className="text-center text-sm text-muted-text">
                    {row.lastOrderDate ? formatDate(row.lastOrderDate) : "â€”"}
                  </TableCell>
                  <TableCell className="text-center">
                    {row.isRepeat ? (
                      <Badge variant="outline" className="border-accent-gold/30 bg-accent-gold/10 text-accent-gold">
                        <Repeat2 className="mr-1 h-3 w-3" />
                        Repeat
                      </Badge>
                    ) : (
                      <span className="text-xs text-muted-text">First order</span>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <DataNote>
        Repeat customers are customers with more than one order booked in the selected period. Total
        Customers is the current count of active customer records.
      </DataNote>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Payments
// ---------------------------------------------------------------------------

export function PaymentsReportSection({
  report,
  onExport,
}: {
  report: ReportPayload;
  onExport: () => void;
}) {
  return (
    <div className="space-y-5">
      <SectionHeader
        title="Payment Report"
        description="Cash collected, outstanding balances, payment status and collection history for the selected period."
        onExport={onExport}
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <MetricTile
          label="Payments Received"
          value={formatCurrency(report.payments.totalPaymentsReceived)}
          hint="Cash collected in period"
          tone="green"
        />
        <MetricTile
          label="Pending Payments"
          value={formatCurrency(report.payments.pendingPayments)}
          hint="Against period orders"
          tone="red"
        />
        <MetricTile
          label="Fully Paid Orders"
          value={report.payments.fullyPaidOrders}
          tone="green"
        />
        <MetricTile
          label="Partially Paid"
          value={report.payments.partiallyPaidOrders}
          tone="gold"
        />
        <MetricTile label="Unpaid Orders" value={report.payments.unpaidOrders} tone="red" />
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card className="border-input-border shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Payments by Method</CardTitle>
            <CardDescription>Cash collected in the selected period.</CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Method</TableHead>
                  <TableHead className="text-center">Payments</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead className="text-center">Share</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {report.payments.paymentsByMethod.length === 0 && (
                  <EmptyRow colSpan={4} message="No payments received in the selected period." />
                )}
                {report.payments.paymentsByMethod.map((row) => (
                  <TableRow key={row.method}>
                    <TableCell className="font-medium capitalize text-secondary-text">
                      {methodLabel(row.method)}
                    </TableCell>
                    <TableCell className="text-center">{row.count}</TableCell>
                    <TableCell className="text-right">{formatCurrency(row.amount)}</TableCell>
                    <TableCell className="text-center text-muted-text">{row.share}%</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card className="border-input-border shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Payment Status Summary</CardTitle>
            <CardDescription>Orders booked in the selected period.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between rounded-lg border border-success-10 bg-success-10/70 px-3 py-2">
              <span className="flex items-center gap-2 text-sm font-medium text-success-500">
                <CheckCircle2 className="h-4 w-4" />
                Fully paid
              </span>
              <span className="text-lg font-bold text-success-500">
                {report.payments.fullyPaidOrders}
              </span>
            </div>
            <div className="flex items-center justify-between rounded-lg border border-warning-100 bg-warning-50/70 px-3 py-2">
              <span className="flex items-center gap-2 text-sm font-medium text-warning-700">
                <Clock className="h-4 w-4" />
                Partially paid
              </span>
              <span className="text-lg font-bold text-warning-700">
                {report.payments.partiallyPaidOrders}
              </span>
            </div>
            <div className="flex items-center justify-between rounded-lg border border-danger-10 bg-danger-10/70 px-3 py-2">
              <span className="flex items-center gap-2 text-sm font-medium text-danger-500">
                <AlertCircle className="h-4 w-4" />
                Unpaid
              </span>
              <span className="text-lg font-bold text-danger-500">
                {report.payments.unpaidOrders}
              </span>
            </div>
            <div className="flex items-center justify-between rounded-lg border border-input-border bg-bg-input px-3 py-2">
              <span className="text-sm font-medium text-secondary-text">Average payment</span>
              <span className="text-lg font-bold text-foreground">
                {formatCurrency(report.payments.averagePayment)}
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="border-input-border shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Payment Collection History</CardTitle>
          <CardDescription>
            {report.payments.collectionHistory.length} payment
            {report.payments.collectionHistory.length === 1 ? "" : "s"} collected in the selected
            period.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Receipt #</TableHead>
                <TableHead>Order #</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead className="text-center">Method</TableHead>
                <TableHead className="text-center">Type</TableHead>
                <TableHead>Reference</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {report.payments.collectionHistory.length === 0 && (
                <EmptyRow colSpan={8} message="No payments collected in the selected period." />
              )}
              {report.payments.collectionHistory.map((row) => (
                <TableRow key={row.id}>
                  <TableCell className="text-sm text-muted-text">{formatDate(row.paidAt)}</TableCell>
                  <TableCell className="font-medium text-secondary-text">{row.receiptNumber}</TableCell>
                  <TableCell>{row.orderNumber}</TableCell>
                  <TableCell>{row.customerName}</TableCell>
                  <TableCell className="text-right font-medium text-success-500">
                    {formatCurrency(row.amount)}
                  </TableCell>
                  <TableCell className="text-center capitalize">
                    {methodLabel(row.method)}
                  </TableCell>
                  <TableCell className="text-center capitalize">{row.paymentType}</TableCell>
                  <TableCell className="text-sm text-muted-text">
                    {row.transactionReference || "â€”"}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <DataNote>
        Payments Received is actual cash collected in the selected period. Pending Payments is the
        unpaid balance of orders booked in the same period. These are separate measures and can move
        in different directions.
      </DataNote>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Deliveries
// ---------------------------------------------------------------------------

export function DeliveriesReportSection({
  report,
  onExport,
}: {
  report: ReportPayload;
  onExport: () => void;
}) {
  const delivery = report.deliveries;

  return (
    <div className="space-y-5">
      <SectionHeader
        title="Delivery Performance Report"
        description="Scheduled, completed, delayed and overdue deliveries calculated from actual delivery records."
        onExport={onExport}
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <MetricTile
          label="Scheduled Deliveries"
          value={delivery.totalScheduledDeliveries}
          hint="Expected in period"
          tone="navy"
        />
        <MetricTile
          label="Delivered"
          value={delivery.deliveredOrders}
          hint="Actual delivery in period"
          tone="green"
        />
        <MetricTile
          label="Overdue"
          value={delivery.overdueDeliveries}
          hint="Past expected date"
          tone="red"
        />
        <MetricTile
          label="Upcoming"
          value={delivery.upcomingDeliveries}
          hint="Expected in period"
          tone="blue"
        />
        <MetricTile
          label="On-Time Performance"
          value={`${delivery.onTimePercentage}%`}
          hint={`${delivery.onTimeDeliveries} on time / ${delivery.delayedDeliveries} delayed`}
          tone="gold"
        />
      </div>

      <Card className="border-input-border shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Delivery Performance</CardTitle>
          <CardDescription>
            On-time performance is calculated from completed schedules in the selected period.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <div className="rounded-lg border border-success-10 bg-success-10/70 p-3 text-center">
              <p className="text-2xl font-bold text-success-500">{delivery.onTimeDeliveries}</p>
              <p className="text-xs font-medium text-success-500">On time</p>
            </div>
            <div className="rounded-lg border border-danger-10 bg-danger-10/70 p-3 text-center">
              <p className="text-2xl font-bold text-danger-500">{delivery.delayedDeliveries}</p>
              <p className="text-xs font-medium text-danger-500">Delayed</p>
            </div>
            <div className="rounded-lg border border-warning-100 bg-warning-50/70 p-3 text-center">
              <p className="text-2xl font-bold text-warning-700">{delivery.overdueDeliveries}</p>
              <p className="text-xs font-medium text-warning-700">Overdue</p>
            </div>
            <div className="rounded-lg border border-input-border bg-accent-gold/10/70 p-3 text-center">
              <p className="text-2xl font-bold text-secondary-text">{delivery.upcomingDeliveries}</p>
              <p className="text-xs font-medium text-secondary-text">Upcoming</p>
            </div>
          </div>
          <div>
            <div className="mb-1 flex items-center justify-between text-xs text-muted-text">
              <span>On-time rate</span>
              <span className="font-semibold text-foreground">{delivery.onTimePercentage}%</span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-bg-input">
              <div
                className="h-full rounded-full bg-success-100 transition-all"
                style={{ width: `${Math.min(100, delivery.onTimePercentage)}%` }}
              />
            </div>
          </div>
          <div className="flex flex-wrap gap-4 text-xs text-muted-text">
            <span>
              Average delay:{" "}
              <strong className="text-foreground">{delivery.averageDelayDays} days</strong>
            </span>
            <span>
              Longest delay: <strong className="text-foreground">{delivery.maxDelayDays} days</strong>
            </span>
            <span>
              Schedules in period:{" "}
              <strong className="text-foreground">{delivery.totalScheduledDeliveries}</strong>
            </span>
          </div>
        </CardContent>
      </Card>

      <Card className="border-input-border shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Delivery Records</CardTitle>
          <CardDescription>
            Orders with an expected or actual delivery date in the selected period.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Order #</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Garment</TableHead>
                <TableHead className="text-center">Expected</TableHead>
                <TableHead className="text-center">Actual</TableHead>
                <TableHead className="text-center">Status</TableHead>
                <TableHead className="text-center">Variance</TableHead>
                <TableHead className="text-right">Order Value</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {delivery.deliveryRows.length === 0 && (
                <EmptyRow colSpan={8} message="No delivery records in the selected period." />
              )}
              {delivery.deliveryRows.map((row) => (
                <TableRow key={row.id}>
                  <TableCell className="font-medium text-secondary-text">{row.orderNumber}</TableCell>
                  <TableCell>{row.customerName}</TableCell>
                  <TableCell className="text-sm">{row.garmentType}</TableCell>
                  <TableCell className="text-center text-sm">
                    {row.expectedDelivery ? formatShortDate(row.expectedDelivery) : "â€”"}
                  </TableCell>
                  <TableCell className="text-center text-sm">
                    {row.actualDelivery ? formatShortDate(row.actualDelivery) : "Pending"}
                  </TableCell>
                  <TableCell className="text-center">
                    <DeliveryStatusBadge status={row.status} />
                  </TableCell>
                  <TableCell className="text-center text-sm">
                    {row.varianceDays !== undefined ? (
                      <span
                        className={
                          row.varianceDays > 0
                            ? "font-medium text-danger-500"
                            : "font-medium text-success-500"
                        }
                      >
                        {row.varianceDays > 0 ? "+" : ""}
                        {row.varianceDays} days
                      </span>
                    ) : row.daysUntilDue !== undefined ? (
                      <span
                        className={
                          row.daysUntilDue < 0
                            ? "font-medium text-danger-500"
                            : "font-medium text-secondary-text"
                        }
                      >
                        {Math.abs(row.daysUntilDue)} days{" "}
                        {row.daysUntilDue < 0 ? "overdue" : "until due"}
                      </span>
                    ) : (
                      "â€”"
                    )}
                  </TableCell>
                  <TableCell className="text-right">{formatCurrency(row.totalAmount)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Business summary
// ---------------------------------------------------------------------------

export function BusinessSummarySection({
  report,
  onExport,
}: {
  report: ReportPayload;
  onExport: () => void;
}) {
  const summary = report.summary;

  return (
    <div className="space-y-5">
      <SectionHeader
        title="Business Summary"
        description="A factual summary of revenue, collections, order completion and delivery performance for the selected period."
        onExport={onExport}
      />

      <Card className="border-input-border bg-gradient-to-br from-accent-gold/80 via-bg-card to-accent-gold/10 shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <BarChart3 className="h-4 w-4 text-accent-gold" />
            Key Observations
          </CardTitle>
          <CardDescription>Generated from the records shown in this report.</CardDescription>
        </CardHeader>
        <CardContent>
          <ul className="grid grid-cols-1 gap-2 text-sm text-secondary-text md:grid-cols-2">
            {summary.observations.map((observation, index) => (
              <li
                key={`${index}-${observation.slice(0, 24)}`}
                className="flex items-start gap-2 rounded-lg border border-white bg-bg-card/80 px-3 py-2 shadow-sm"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 flex-shrink-0 text-accent-gold" />
                <span>{observation}</span>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card className="border-input-border shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <Wallet className="h-4 w-4 text-accent-gold" />
              Revenue &amp; Payments
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <SummaryLine
              label="Revenue generated (order value)"
              value={formatCurrency(summary.revenueGenerated)}
              strong
            />
            <SummaryLine
              label="Payments collected"
              value={formatCurrency(summary.paymentsCollected)}
              valueClassName="text-success-500"
            />
            <SummaryLine
              label="Outstanding balance"
              value={formatCurrency(summary.outstandingBalance)}
              valueClassName="text-danger-500"
            />
            <SummaryLine label="Collection rate" value={`${summary.collectionRate}%`} strong />
            <p className="pt-1 text-xs leading-5 text-muted-text">
              Revenue is order value booked in the period. Payments collected is actual cash received
              in the period. Outstanding is the unpaid balance of orders booked in the period.
            </p>
          </CardContent>
        </Card>

        <Card className="border-input-border shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <PackageCheck className="h-4 w-4 text-accent-gold" />
              Order Completion
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <SummaryLine label="Total orders" value={summary.orderCompletion.total} strong />
            <SummaryLine
              label="Completed"
              value={summary.orderCompletion.completed}
              valueClassName="text-success-500"
            />
            <SummaryLine
              label="Active"
              value={summary.orderCompletion.active}
              valueClassName="text-accent-gold"
            />
            <SummaryLine
              label="Cancelled"
              value={summary.orderCompletion.cancelled}
              valueClassName="text-danger-500"
            />
            <SummaryLine
              label="Completion rate (of non-cancelled)"
              value={`${summary.orderCompletion.rate}%`}
              strong
            />
          </CardContent>
        </Card>

        <Card className="border-input-border shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <ShoppingBag className="h-4 w-4 text-accent-gold" />
              Most Popular Garments
            </CardTitle>
          </CardHeader>
          <CardContent>
            {summary.mostPopularGarments.length > 0 ? (
              <div className="space-y-2">
                {summary.mostPopularGarments.map((garment, index) => (
                  <div
                    key={garment.garmentType}
                    className="flex items-center justify-between rounded-lg border border-input-border bg-bg-input/70 px-3 py-2"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-accent-gold text-[10px] font-bold text-button-text">
                        {index + 1}
                      </span>
                      <span className="truncate text-sm font-medium text-foreground">
                        {garment.garmentType}
                      </span>
                    </div>
                    <span className="ml-3 flex-shrink-0 text-xs text-muted-text">
                      {garment.count} order{garment.count === 1 ? "" : "s"} &middot; {garment.share}%
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-text">No non-cancelled orders in the selected period.</p>
            )}
          </CardContent>
        </Card>

        <Card className="border-input-border shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <Truck className="h-4 w-4 text-accent-gold" />
              Delivery Performance
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <SummaryLine
              label="On-time deliveries"
              value={summary.deliveryPerformance.onTime}
              valueClassName="text-success-500"
            />
            <SummaryLine
              label="Delayed deliveries"
              value={summary.deliveryPerformance.delayed}
              valueClassName="text-danger-500"
            />
            <SummaryLine
              label="Overdue deliveries"
              value={summary.deliveryPerformance.overdue}
              valueClassName="text-warning-700"
            />
            <SummaryLine
              label="Upcoming deliveries"
              value={summary.deliveryPerformance.upcoming}
              valueClassName="text-secondary-text"
            />
            <SummaryLine
              label="On-time rate"
              value={`${summary.deliveryPerformance.onTimeRate}%`}
              strong
            />
            <SummaryLine
              label="Average delay"
              value={`${summary.deliveryPerformance.averageDelayDays} days`}
            />
          </CardContent>
        </Card>
      </div>

      <DataNote>
        This summary only states what the underlying records show. It does not infer trends or
        recommend actions beyond the selected reporting period.
      </DataNote>
    </div>
  );
}

function SummaryLine({
  label,
  value,
  strong,
  valueClassName,
}: {
  label: string;
  value: string | number;
  strong?: boolean;
  valueClassName?: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-input-border pb-1.5 last:border-0">
      <span className="text-secondary-text">{label}</span>
      <span className={cn(strong ? "font-bold text-foreground" : "font-medium", valueClassName)}>
        {value}
      </span>
    </div>
  );
}



