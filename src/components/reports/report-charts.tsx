"use client";

import type { ReactNode } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { BarChart3, CreditCard, PieChart as PieChartIcon, Truck, Users } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { cn, formatCurrency, getOrderStatusConfig } from "@/lib/utils";
import type {
  DeliveryPerformancePoint,
  GarmentCount,
  OrderStatusCount,
  PaymentMethodTotal,
  ReportPayload,
  SalesBucket,
  SalesGranularity,
} from "@/lib/report-analytics";

export const CHART_COLORS = [
  "#101C2C",
  "#C6A15B",
  "#22C55E",
  "#3B82F6",
  "#EF4444",
  "#F59E0B",
  "#8B5CF6",
  "#EC4899",
  "#06B6D4",
  "#84CC16",
];

const TOOLTIP_STYLE = {
  backgroundColor: "#ffffff",
  border: "1px solid #E5E7EB",
  borderRadius: "8px",
  boxShadow: "0 8px 20px -12px rgba(16, 28, 44, 0.35)",
  fontSize: "12px",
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

function compactCurrency(value: number): string {
  if (value >= 10000000) return `â‚¹${(value / 10000000).toFixed(1)}Cr`;
  if (value >= 100000) return `â‚¹${(value / 100000).toFixed(1)}L`;
  if (value >= 1000) return `â‚¹${(value / 1000).toFixed(0)}k`;
  return `â‚¹${value}`;
}

function ChartCard({
  title,
  description,
  icon,
  children,
  className,
}: {
  title: string;
  description?: string;
  icon?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <Card className={cn("border-input-border shadow-sm", className)}>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base font-semibold">
          {icon && <span className="text-accent-gold">{icon}</span>}
          {title}
        </CardTitle>
        {description && <CardDescription className="text-xs">{description}</CardDescription>}
      </CardHeader>
      <CardContent className="pt-0">{children}</CardContent>
    </Card>
  );
}

function ChartEmpty({ message }: { message: string }) {
  return (
    <div className="flex h-full min-h-[200px] items-center justify-center rounded-lg border border-dashed border-input-border bg-bg-input/60 px-6 text-center text-sm text-muted-text">
      {message}
    </div>
  );
}

export interface RevenueChartProps {
  data: SalesBucket[];
  granularity: SalesGranularity;
  title?: string;
  description?: string;
  className?: string;
}

export function RevenueChart({
  data,
  granularity,
  title = "Revenue & Collections",
  description,
  className,
}: RevenueChartProps) {
  const hasData = data.some((bucket) => bucket.orderValue > 0 || bucket.received > 0);

  return (
    <ChartCard
      title={title}
      description={
        description ||
        "Order value booked versus payments received. Outstanding is shown against the orders booked in each bucket."
      }
      icon={<BarChart3 className="h-4 w-4" />}
      className={className}
    >
      <div className="h-72 w-full">
        {hasData ? (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
              <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="#E5E7EB" />
              <XAxis
                dataKey="shortLabel"
                tick={{ fontSize: 11, fill: "#6B7280" }}
                axisLine={{ stroke: "#E5E7EB" }}
                tickLine={false}
                minTickGap={12}
                interval={granularity === "daily" ? "preserveStartEnd" : 0}
              />
              <YAxis
                tickFormatter={(value) => compactCurrency(Number(value))}
                tick={{ fontSize: 11, fill: "#6B7280" }}
                axisLine={false}
                tickLine={false}
                width={58}
              />
              <Tooltip
                contentStyle={TOOLTIP_STYLE}
                formatter={(value: unknown, name: unknown) => [
                  formatCurrency(Number(value) || 0),
                  String(name ?? ""),
                ]}
                labelFormatter={(_label: unknown, payload: unknown) => {
                  const first = Array.isArray(payload)
                    ? (payload[0] as { payload?: { label?: string } } | undefined)
                    : undefined;
                  return first?.payload?.label ?? "";
                }}
                cursor={{ fill: "rgba(16, 28, 44, 0.04)" }}
              />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar
                dataKey="orderValue"
                name="Order value"
                fill={CHART_COLORS[0]}
                radius={[4, 4, 0, 0]}
                maxBarSize={44}
              />
              <Bar
                dataKey="received"
                name="Payments received"
                fill={CHART_COLORS[1]}
                radius={[4, 4, 0, 0]}
                maxBarSize={44}
              />
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <ChartEmpty message="No revenue or payment activity in the selected period." />
        )}
      </div>
    </ChartCard>
  );
}

export function OrderStatusChart({ data }: { data: OrderStatusCount[] }) {
  const chartData = data
    .filter((item) => item.count > 0)
    .map((item, index) => ({
      name: getOrderStatusConfig(item.status).label,
      value: item.count,
      fill: CHART_COLORS[index % CHART_COLORS.length],
    }));

  return (
    <ChartCard
      title="Order Status Distribution"
      description="Every order booked in the selected period, grouped by production status."
      icon={<PieChartIcon className="h-4 w-4" />}
    >
      <div className="h-64 w-full">
        {chartData.length > 0 ? (
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={chartData}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                innerRadius={54}
                outerRadius={92}
                paddingAngle={2}
                label={(props: unknown) => {
                  const point = props as { name?: string | number; percent?: number };
                  return `${point.name ?? ""} ${(Number(point.percent || 0) * 100).toFixed(0)}%`;
                }}
                labelLine={false}
              >
                {chartData.map((item) => (
                  <Cell key={item.name} fill={item.fill} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={TOOLTIP_STYLE}
                formatter={(value: unknown) => [`${Number(value) || 0} orders`, "Orders"]}
              />
            </PieChart>
          </ResponsiveContainer>
        ) : (
          <ChartEmpty message="No orders in the selected period." />
        )}
      </div>
    </ChartCard>
  );
}

export function GarmentChart({ data }: { data: GarmentCount[] }) {
  const chartData = data.slice(0, 8);

  return (
    <ChartCard
      title="Garment Category Distribution"
      description="Most frequently ordered garments in the selected period (cancelled orders excluded)."
      icon={<Users className="h-4 w-4" />}
    >
      <div className="h-64 w-full">
        {chartData.length > 0 ? (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={chartData}
              layout="vertical"
              margin={{ top: 4, right: 16, left: 0, bottom: 0 }}
            >
              <CartesianGrid horizontal={false} strokeDasharray="3 3" stroke="#E5E7EB" />
              <XAxis
                type="number"
                allowDecimals={false}
                tick={{ fontSize: 11, fill: "#6B7280" }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                type="category"
                dataKey="garmentType"
                width={128}
                tick={{ fontSize: 11, fill: "#374151" }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                contentStyle={TOOLTIP_STYLE}
                formatter={(value: unknown) => [`${Number(value) || 0} orders`, "Orders"]}
                cursor={{ fill: "rgba(16, 28, 44, 0.04)" }}
              />
              <Bar dataKey="count" radius={[0, 4, 4, 0]} maxBarSize={22}>
                {chartData.map((item, index) => (
                  <Cell key={item.garmentType} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <ChartEmpty message="No garment orders in the selected period." />
        )}
      </div>
    </ChartCard>
  );
}

export function PaymentMethodChart({ data }: { data: PaymentMethodTotal[] }) {
  const chartData = data
    .filter((item) => item.amount > 0)
    .map((item, index) => ({
      name: methodLabel(item.method),
      value: item.amount,
      count: item.count,
      fill: CHART_COLORS[index % CHART_COLORS.length],
    }));

  return (
    <ChartCard
      title="Payment Method Distribution"
      description="Cash collected in the selected period, grouped by payment method."
      icon={<CreditCard className="h-4 w-4" />}
    >
      <div className="h-64 w-full">
        {chartData.length > 0 ? (
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={chartData}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                innerRadius={54}
                outerRadius={92}
                paddingAngle={2}
                label={(props: unknown) => {
                  const point = props as { name?: string | number; percent?: number };
                  const percent = Number(point.percent || 0);
                  return percent > 0.04
                    ? `${point.name ?? ""} ${(percent * 100).toFixed(0)}%`
                    : "";
                }}
                labelLine={false}
              >
                {chartData.map((item) => (
                  <Cell key={item.name} fill={item.fill} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={TOOLTIP_STYLE}
                formatter={(value: unknown, _name: unknown, item: unknown) => {
                  const entry = item as { payload?: { count?: number } } | undefined;
                  return [
                    formatCurrency(Number(value) || 0),
                    `${entry?.payload?.count || 0} payments`,
                  ];
                }}
              />
            </PieChart>
          </ResponsiveContainer>
        ) : (
          <ChartEmpty message="No payments received in the selected period." />
        )}
      </div>
    </ChartCard>
  );
}

export function DeliveryPerformanceChart({ data }: { data: DeliveryPerformancePoint[] }) {
  const hasData = data.some((item) => item.value > 0);

  return (
    <ChartCard
      title="Delivery Performance"
      description="Delivery schedules in the selected period, based on actual delivery records."
      icon={<Truck className="h-4 w-4" />}
    >
      <div className="h-64 w-full">
        {hasData ? (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
              <CartesianGrid vertical={false} strokeDasharray="3 3" stroke="#E5E7EB" />
              <XAxis
                dataKey="name"
                tick={{ fontSize: 11, fill: "#6B7280" }}
                axisLine={{ stroke: "#E5E7EB" }}
                tickLine={false}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fontSize: 11, fill: "#6B7280" }}
                axisLine={false}
                tickLine={false}
                width={34}
              />
              <Tooltip
                contentStyle={TOOLTIP_STYLE}
                formatter={(value: unknown) => [`${Number(value) || 0} deliveries`, "Deliveries"]}
                cursor={{ fill: "rgba(16, 28, 44, 0.04)" }}
              />
              <Bar dataKey="value" radius={[4, 4, 0, 0]} maxBarSize={56}>
                {data.map((item) => (
                  <Cell key={item.name} fill={item.fill} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <ChartEmpty message="No deliveries scheduled in the selected period." />
        )}
      </div>
    </ChartCard>
  );
}

export function ReportsChartsGrid({ report }: { report: ReportPayload }) {
  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
      <RevenueChart
        data={report.sales.monthly}
        granularity="monthly"
        title="Monthly Revenue"
        description="Order value booked each month versus payments received in the selected period."
        className="lg:col-span-2"
      />
      <OrderStatusChart data={report.orders.ordersByStatus} />
      <GarmentChart data={report.orders.ordersByGarment} />
      <PaymentMethodChart data={report.payments.paymentsByMethod} />
      <DeliveryPerformanceChart data={report.deliveries.performance} />
    </div>
  );
}

