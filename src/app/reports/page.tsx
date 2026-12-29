"use client";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  Clock,
  Download,
  FileDown,
  IndianRupee,
  Loader2,
  Printer,
  RefreshCw,
  ShoppingBag,
  Truck,
  UserPlus,
  Users,
  Wallet,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/loading";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ReportDateFilter } from "@/components/reports/report-date-filter";
import { ReportKpiCard } from "@/components/reports/report-kpi-card";
import { ReportsChartsGrid } from "@/components/reports/report-charts";
import {
  BusinessSummarySection,
  CustomersReportSection,
  DeliveriesReportSection,
  OrdersReportSection,
  PaymentsReportSection,
  SalesReportSection,
} from "@/components/reports/report-sections";
import {
  reportService,
  type DateRange,
  type DateRangePreset,
  type ReportPayload,
  type SalesGranularity,
} from "@/services/report.service";
import { formatRangeLabel, getDateRange } from "@/lib/report-analytics";
import { exportReportCsv, printReport, type ReportCsvKind } from "@/lib/report-export";
import { formatCurrency, formatDate } from "@/lib/utils";

const TAB_EXPORT_KIND: Record<string, ReportCsvKind> = {
  sales: "sales",
  orders: "orders",
  customers: "customers",
  payments: "payments",
  deliveries: "deliveries",
  summary: "summary",
};

interface ReportRequestState {
  key: string;
  status: "loading" | "ready" | "error";
  report?: ReportPayload;
  error?: string;
}

export default function ReportsPage() {
  const [preset, setPreset] = useState<DateRangePreset>("thisMonth");
  const [range, setRange] = useState<DateRange>(() => getDateRange("thisMonth"));
  const [customStart, setCustomStart] = useState(() => getDateRange("thisMonth").start);
  const [customEnd, setCustomEnd] = useState(() => getDateRange("thisMonth").end);
  const [requestState, setRequestState] = useState<ReportRequestState>({
    key: "",
    status: "loading",
  });
  const [refreshToken, setRefreshToken] = useState(0);
  const [granularity, setGranularity] = useState<SalesGranularity>("monthly");
  const [activeTab, setActiveTab] = useState("sales");

  const requestKey = `${range.start}|${range.end}|${refreshToken}`;
  const isCurrentRequest = requestState.key === requestKey;
  const displayReport =
    isCurrentRequest && requestState.status === "ready" ? requestState.report ?? null : null;
  const loading = !isCurrentRequest || requestState.status === "loading";
  const error =
    isCurrentRequest && requestState.status === "error"
      ? requestState.error ?? "Unable to load report data."
      : null;

  useEffect(() => {
    let cancelled = false;

    reportService
      .getReport(range)
      .then((data) => {
        if (cancelled) return;
        setRequestState({ key: requestKey, status: "ready", report: data });
      })
      .catch((cause) => {
        if (cancelled) return;
        setRequestState({
          key: requestKey,
          status: "error",
          error: cause instanceof Error ? cause.message : "Unable to load report data.",
        });
      });

    return () => {
      cancelled = true;
    };
  }, [range, requestKey]);

  const handlePresetChange = (nextPreset: DateRangePreset) => {
    setPreset(nextPreset);
    if (nextPreset !== "custom") {
      const nextRange = getDateRange(nextPreset);
      setRange(nextRange);
      setCustomStart(nextRange.start);
      setCustomEnd(nextRange.end);
    }
  };

  const handleApplyCustom = () => {
    if (!customStart || !customEnd) {
      toast.error("Choose both a start date and an end date.");
      return;
    }
    if (customStart > customEnd) {
      toast.error("The start date must be on or before the end date.");
      return;
    }
    setRange({ start: customStart, end: customEnd });
  };

  const handleRefresh = () => {
    setRefreshToken((token) => token + 1);
    toast.success("Refreshing report data.");
  };

  const handleExport = (kind?: ReportCsvKind) => {
    if (!displayReport) {
      toast.error("Report data is still loading.");
      return;
    }
    const exportKind = kind || TAB_EXPORT_KIND[activeTab] || "overview";
    exportReportCsv(exportKind, displayReport, granularity);
    toast.success("CSV exported with the filtered report data.");
  };

  const handlePrint = () => {
    if (!displayReport) {
      toast.error("Report data is still loading.");
      return;
    }
    printReport(displayReport);
  };

  const handlePdf = () => {
    if (!displayReport) {
      toast.error("Report data is still loading.");
      return;
    }
    printReport(displayReport);
    toast.info("Choose â€œSave as PDFâ€ as the destination in the print dialog.");
  };

  return (
    <DashboardShell>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-accent-gold">
              <span className="h-1.5 w-1.5 rounded-full bg-accent-gold" />
              Business intelligence
            </div>
            <h1 className="mt-1 text-2xl font-bold text-foreground">Reports &amp; Analytics</h1>
            <p className="mt-1 max-w-2xl text-sm text-secondary-text">
              Monitor revenue, orders, customers, payments and delivery performance from the same
              records used across Imran Studio.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handleRefresh}
              disabled={loading}
              className="gap-2"
            >
              <RefreshCw className={loading ? "h-4 w-4 animate-spin" : "h-4 w-4"} />
              Refresh
            </Button>
            <Button variant="outline" size="sm" onClick={handlePrint} className="gap-2">
              <Printer className="h-4 w-4" />
              Print
            </Button>
            <Button variant="outline" size="sm" onClick={handlePdf} className="gap-2">
              <FileDown className="h-4 w-4" />
              Save as PDF
            </Button>
            <Button variant="navy" size="sm" onClick={() => handleExport()} className="gap-2">
              <Download className="h-4 w-4" />
              Export CSV
            </Button>
          </div>
        </div>

        {/* Date filter */}
        <Card className="border-input-border shadow-sm">
          <CardContent className="flex flex-col gap-4 p-4 lg:flex-row lg:items-end lg:justify-between">
            <ReportDateFilter
              preset={preset}
              customStart={customStart}
              customEnd={customEnd}
              onPresetChange={handlePresetChange}
              onCustomStartChange={setCustomStart}
              onCustomEndChange={setCustomEnd}
              onApplyCustom={handleApplyCustom}
            />
            <div className="flex flex-col gap-1 text-xs text-muted-text lg:items-end">
              <span className="inline-flex items-center gap-1.5 font-semibold text-secondary-text">
                <CalendarDays className="h-4 w-4 text-accent-gold" />
                {formatRangeLabel(range)}
              </span>
              {displayReport ? (
                <span>
                  Generated {formatDate(displayReport.generatedAt)} at{" "}
                  {new Date(displayReport.generatedAt).toLocaleTimeString("en-IN", {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Preparing report dataâ€¦
                </span>
              )}
              <span>Source: shared customers, orders, payments and deliveries</span>
            </div>
          </CardContent>
        </Card>

        {loading && !displayReport && <ReportSkeleton />}

        {!loading && error && !displayReport && (
          <Card className="border-danger-10 bg-danger-10/40 shadow-sm">
            <CardContent className="flex flex-col items-center justify-center gap-3 p-10 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-danger-10 text-danger-500">
                <AlertCircle className="h-6 w-6" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-foreground">Could not load reports</h2>
                <p className="mt-1 text-sm text-muted-text">{error}</p>
              </div>
              <Button variant="navy" size="sm" onClick={handleRefresh}>
                Try again
              </Button>
            </CardContent>
          </Card>
        )}

        {displayReport && (
          <>
            {/* Overview heading */}
            <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2 className="text-lg font-semibold text-foreground">Business Overview</h2>
                <p className="text-sm text-muted-text">
                  Headline figures for {displayReport.rangeLabel}.
                  {loading && (
                    <span className="ml-2 inline-flex items-center gap-1 text-accent-gold">
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Updatingâ€¦
                    </span>
                  )}
                </p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => handleExport("overview")}
                className="w-fit gap-2 text-secondary-text"
              >
                <Download className="h-3.5 w-3.5" />
                Export overview CSV
              </Button>
            </div>

            {/* KPI cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
              <ReportKpiCard
                label="Total Revenue"
                value={formatCurrency(displayReport.overview.totalRevenue)}
                hint="Order value booked in period"
                icon={<IndianRupee className="h-4 w-4" />}
                tone="navy"
              />
              <ReportKpiCard
                label="Payments Received"
                value={formatCurrency(displayReport.overview.totalPaymentsReceived)}
                hint="Actual cash collected"
                icon={<Wallet className="h-4 w-4" />}
                tone="green"
              />
              <ReportKpiCard
                label="Outstanding Payments"
                value={formatCurrency(displayReport.overview.outstandingPayments)}
                hint="Unpaid on period orders"
                icon={<AlertCircle className="h-4 w-4" />}
                tone="red"
              />
              <ReportKpiCard
                label="Total Orders"
                value={displayReport.overview.totalOrders}
                hint="Booked in period"
                icon={<ShoppingBag className="h-4 w-4" />}
                tone="blue"
              />
              <ReportKpiCard
                label="Completed Orders"
                value={displayReport.overview.completedOrders}
                hint={`${displayReport.overview.completionRate}% completion`}
                icon={<CheckCircle2 className="h-4 w-4" />}
                tone="green"
              />
              <ReportKpiCard
                label="Active Orders"
                value={displayReport.overview.activeOrders}
                hint="In progress"
                icon={<Clock className="h-4 w-4" />}
                tone="gold"
              />
              <ReportKpiCard
                label="Cancelled Orders"
                value={displayReport.overview.cancelledOrders}
                hint="In period"
                icon={<XCircle className="h-4 w-4" />}
                tone="red"
              />
              <ReportKpiCard
                label="Total Customers"
                value={displayReport.overview.totalCustomers}
                hint="All active customers"
                icon={<Users className="h-4 w-4" />}
                tone="navy"
              />
              <ReportKpiCard
                label="New Customers"
                value={displayReport.overview.newCustomers}
                hint="Registered in period"
                icon={<UserPlus className="h-4 w-4" />}
                tone="green"
              />
              <ReportKpiCard
                label="Upcoming Deliveries"
                value={displayReport.overview.upcomingDeliveries}
                hint="Expected in period"
                icon={<Truck className="h-4 w-4" />}
                tone="gold"
              />
            </div>

            {/* Revenue vs payments explanation */}
            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              <div className="rounded-xl border border-input-border bg-accent-gold/10 p-4">
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-secondary-text">
                  Revenue (order value)
                </p>
                <p className="mt-1 text-xl font-bold text-foreground">
                  {formatCurrency(displayReport.overview.totalRevenue)}
                </p>
                <p className="mt-1 text-xs leading-5 text-muted-text">
                  Value of non-cancelled orders booked in the selected period.
                </p>
              </div>
              <div className="rounded-xl border border-success-10 bg-success-10/50 p-4">
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-success-500">
                  Payments received
                </p>
                <p className="mt-1 text-xl font-bold text-success-500">
                  {formatCurrency(displayReport.overview.totalPaymentsReceived)}
                </p>
                <p className="mt-1 text-xs leading-5 text-muted-text">
                  Actual cash collected in the selected period, including payments for earlier
                  orders.
                </p>
              </div>
              <div className="rounded-xl border border-danger-10 bg-danger-10/50 p-4">
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-danger-500">
                  Outstanding payments
                </p>
                <p className="mt-1 text-xl font-bold text-danger-500">
                  {formatCurrency(displayReport.overview.outstandingPayments)}
                </p>
                <p className="mt-1 text-xs leading-5 text-muted-text">
                  Unpaid balance on orders booked in the selected period.
                </p>
              </div>
            </div>

            {/* Charts */}
            <div>
              <div className="mb-3 flex items-end justify-between">
                <div>
                  <h2 className="text-lg font-semibold text-foreground">Charts &amp; Visualizations</h2>
                  <p className="text-sm text-muted-text">
                    Revenue, order mix, payment methods and delivery performance.
                  </p>
                </div>
              </div>
              <ReportsChartsGrid report={displayReport} />
            </div>

            {/* Detailed reports */}
            <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
              <TabsList className="grid h-auto w-full grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-1 bg-bg-input p-1">
                <TabsTrigger value="sales" className="py-2">
                  Sales
                </TabsTrigger>
                <TabsTrigger value="orders" className="py-2">
                  Orders
                </TabsTrigger>
                <TabsTrigger value="customers" className="py-2">
                  Customers
                </TabsTrigger>
                <TabsTrigger value="payments" className="py-2">
                  Payments
                </TabsTrigger>
                <TabsTrigger value="deliveries" className="py-2">
                  Deliveries
                </TabsTrigger>
                <TabsTrigger value="summary" className="py-2">
                  Business Summary
                </TabsTrigger>
              </TabsList>

              <TabsContent value="sales" className="mt-0">
                <SalesReportSection
                  report={displayReport}
                  granularity={granularity}
                  onGranularityChange={setGranularity}
                  onExport={() => handleExport("sales")}
                />
              </TabsContent>

              <TabsContent value="orders" className="mt-0">
                <OrdersReportSection
                  report={displayReport}
                  onExport={() => handleExport("orders")}
                />
              </TabsContent>

              <TabsContent value="customers" className="mt-0">
                <CustomersReportSection
                  report={displayReport}
                  onExport={() => handleExport("customers")}
                />
              </TabsContent>

              <TabsContent value="payments" className="mt-0">
                <PaymentsReportSection
                  report={displayReport}
                  onExport={() => handleExport("payments")}
                />
              </TabsContent>

              <TabsContent value="deliveries" className="mt-0">
                <DeliveriesReportSection
                  report={displayReport}
                  onExport={() => handleExport("deliveries")}
                />
              </TabsContent>

              <TabsContent value="summary" className="mt-0">
                <BusinessSummarySection
                  report={displayReport}
                  onExport={() => handleExport("summary")}
                />
              </TabsContent>
            </Tabs>
          </>
        )}
      </div>
    </DashboardShell>
  );
}

function ReportSkeleton() {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Skeleton className="h-5 w-48" />
        <Skeleton className="h-4 w-72" />
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        {Array.from({ length: 10 }).map((_, index) => (
          <Skeleton key={index} className="h-[104px] w-full rounded-xl" />
        ))}
      </div>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        {Array.from({ length: 3 }).map((_, index) => (
          <Skeleton key={index} className="h-24 w-full rounded-xl" />
        ))}
      </div>
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Skeleton className="h-80 w-full rounded-xl lg:col-span-2" />
        {Array.from({ length: 4 }).map((_, index) => (
          <Skeleton key={index} className="h-72 w-full rounded-xl" />
        ))}
      </div>
      <Skeleton className="h-64 w-full rounded-xl" />
    </div>
  );
}



