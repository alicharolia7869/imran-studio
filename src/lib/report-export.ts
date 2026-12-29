/**
 * Report export utilities - CSV, print and print-to-PDF.
 *
 * No extra PDF dependency is added. The print document is rendered in a hidden
 * iframe and handed to the browser print dialog, where "Save as PDF" is
 * available on every modern browser.
 */

import {
  daysBetween,
  formatInr,
  formatShortDate,
  type ReportPayload,
  type SalesGranularity,
} from "./report-analytics";

export type ReportCsvKind =
  | "overview"
  | "sales"
  | "orders"
  | "customers"
  | "payments"
  | "deliveries"
  | "summary";

type CsvValue = string | number | null | undefined;

function csvEscape(value: CsvValue): string {
  const text = value === null || value === undefined ? "" : String(value);
  return `"${text.replace(/"/g, '""')}"`;
}

export function buildCsvContent(headers: string[], rows: CsvValue[][]): string {
  return [headers, ...rows].map((row) => row.map(csvEscape).join(",")).join("\r\n");
}

export function downloadCsv(
  filename: string,
  headers: string[],
  rows: CsvValue[][]
): void {
  const content = buildCsvContent(headers, rows);
  const blob = new Blob(["\uFEFF", content], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename.replace(/[^\w.-]+/g, "-");
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

const ORDER_STATUS_LABELS: Record<string, string> = {
  draft: "Draft",
  confirmed: "Confirmed",
  in_progress: "In Progress",
  ready: "Ready for Delivery",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

const PAYMENT_STATUS_LABELS: Record<string, string> = {
  paid: "Paid",
  partial: "Partial",
  unpaid: "Unpaid",
};

const DELIVERY_STATUS_LABELS: Record<string, string> = {
  on_time: "On time",
  delayed: "Delayed",
  overdue: "Overdue",
  upcoming: "Upcoming",
};

const METHOD_LABELS: Record<string, string> = {
  cash: "Cash",
  upi: "UPI",
  card: "Card",
  bank: "Bank Transfer",
  online: "Online",
};

function orderStatus(status: string): string {
  return ORDER_STATUS_LABELS[status] || status;
}

function paymentStatus(status: string): string {
  return PAYMENT_STATUS_LABELS[status] || status;
}

function deliveryStatus(status: string): string {
  return DELIVERY_STATUS_LABELS[status] || status;
}

function methodLabel(method: string): string {
  return METHOD_LABELS[method] || method;
}

export function exportReportCsv(
  kind: ReportCsvKind,
  report: ReportPayload,
  granularity: SalesGranularity = "monthly"
): void {
  const suffix = `${report.range.start}-to-${report.range.end}`;

  if (kind === "overview") {
    const o = report.overview;
    downloadCsv(
      `imran-studio-overview-${suffix}.csv`,
      ["Metric", "Value"],
      [
        ["Period", report.rangeLabel],
        ["Total Revenue (order value)", o.totalRevenue],
        ["Total Payments Received", o.totalPaymentsReceived],
        ["Outstanding Payments", o.outstandingPayments],
        ["Total Orders", o.totalOrders],
        ["Completed Orders", o.completedOrders],
        ["Active Orders", o.activeOrders],
        ["Cancelled Orders", o.cancelledOrders],
        ["Total Customers", o.totalCustomers],
        ["New Customers", o.newCustomers],
        ["Upcoming Deliveries", o.upcomingDeliveries],
        ["Overdue Deliveries", o.overdueDeliveries],
        ["Collection Rate (%)", o.collectionRate],
        ["Completion Rate (%)", o.completionRate],
        ["Average Order Value", o.averageOrderValue],
      ]
    );
    return;
  }

  if (kind === "sales") {
    const buckets =
      granularity === "daily"
        ? report.sales.daily
        : granularity === "weekly"
          ? report.sales.weekly
          : granularity === "yearly"
            ? report.sales.yearly
            : report.sales.monthly;
    downloadCsv(
      `imran-studio-sales-${granularity}-${suffix}.csv`,
      [
        "Period",
        "Start",
        "End",
        "Order Value (INR)",
        "Payments Received (INR)",
        "Outstanding (INR)",
        "Orders",
        "Payments",
      ],
      buckets.map((bucket) => [
        bucket.label,
        bucket.start,
        bucket.end,
        bucket.orderValue,
        bucket.received,
        bucket.outstanding,
        bucket.orderCount,
        bucket.paymentCount,
      ])
    );
    return;
  }

  if (kind === "orders") {
    downloadCsv(
      `imran-studio-orders-${suffix}.csv`,
      [
        "Order #",
        "Order Date",
        "Customer",
        "Garment",
        "Status",
        "Order Value (INR)",
        "Paid (INR)",
        "Outstanding (INR)",
        "Payment Status",
        "Expected Delivery",
        "Actual Delivery",
      ],
      report.orders.orderRows.map((row) => [
        row.orderNumber,
        row.createdAt.slice(0, 10),
        row.customerName,
        row.garmentType,
        orderStatus(row.status),
        row.totalAmount,
        row.totalPaid,
        row.outstanding,
        paymentStatus(row.paymentStatus),
        row.expectedDelivery.slice(0, 10),
        row.actualDelivery ? row.actualDelivery.slice(0, 10) : "",
      ])
    );
    return;
  }

  if (kind === "customers") {
    downloadCsv(
      `imran-studio-customers-${suffix}.csv`,
      [
        "Customer",
        "Phone",
        "City",
        "Orders",
        "Completed",
        "Active",
        "Cancelled",
        "Spent (INR)",
        "Paid (INR)",
        "Outstanding (INR)",
        "Last Order",
        "Repeat Customer",
      ],
      report.customers.customerHistory.map((row) => [
        row.name,
        row.phone,
        row.city || "",
        row.orders,
        row.completedOrders,
        row.activeOrders,
        row.cancelledOrders,
        row.spent,
        row.paid,
        row.outstanding,
        row.lastOrderDate ? row.lastOrderDate.slice(0, 10) : "",
        row.isRepeat ? "Yes" : "No",
      ])
    );
    return;
  }

  if (kind === "payments") {
    downloadCsv(
      `imran-studio-payments-${suffix}.csv`,
      [
        "Date",
        "Receipt #",
        "Order #",
        "Customer",
        "Amount (INR)",
        "Method",
        "Type",
        "Reference",
      ],
      report.payments.collectionHistory.map((row) => [
        row.paidAt.slice(0, 10),
        row.receiptNumber,
        row.orderNumber,
        row.customerName,
        row.amount,
        methodLabel(row.method),
        row.paymentType,
        row.transactionReference || "",
      ])
    );
    return;
  }

  if (kind === "deliveries") {
    downloadCsv(
      `imran-studio-deliveries-${suffix}.csv`,
      [
        "Order #",
        "Customer",
        "Garment",
        "Expected Delivery",
        "Actual Delivery",
        "Status",
        "Variance (days)",
        "Days Until Due",
        "Order Value (INR)",
      ],
      report.deliveries.deliveryRows.map((row) => [
        row.orderNumber,
        row.customerName,
        row.garmentType,
        row.expectedDelivery,
        row.actualDelivery || "",
        deliveryStatus(row.status),
        row.varianceDays ?? "",
        row.daysUntilDue ?? "",
        row.totalAmount,
      ])
    );
    return;
  }

  const summary = report.summary;
  downloadCsv(
    `imran-studio-summary-${suffix}.csv`,
    ["Metric", "Value"],
    [
      ["Period", report.rangeLabel],
      ["Revenue Generated (INR)", summary.revenueGenerated],
      ["Payments Collected (INR)", summary.paymentsCollected],
      ["Outstanding Balance (INR)", summary.outstandingBalance],
      ["Collection Rate (%)", summary.collectionRate],
      ["Total Orders", summary.orderCompletion.total],
      ["Completed Orders", summary.orderCompletion.completed],
      ["Active Orders", summary.orderCompletion.active],
      ["Cancelled Orders", summary.orderCompletion.cancelled],
      ["Completion Rate (%)", summary.orderCompletion.rate],
      ["On-Time Deliveries", summary.deliveryPerformance.onTime],
      ["Delayed Deliveries", summary.deliveryPerformance.delayed],
      ["Overdue Deliveries", summary.deliveryPerformance.overdue],
      ["Upcoming Deliveries", summary.deliveryPerformance.upcoming],
      ["On-Time Rate (%)", summary.deliveryPerformance.onTimeRate],
      ["Average Delay (days)", summary.deliveryPerformance.averageDelayDays],
      ...summary.mostPopularGarments.map((garment, index) => [
        `Most Ordered Garment #${index + 1}`,
        `${garment.garmentType} (${garment.count} orders, ${garment.share}%)`,
      ]),
      ...summary.observations.map((observation, index) => [
        `Observation ${index + 1}`,
        observation,
      ]),
    ]
  );
}

function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function tableHtml(headers: string[], rows: Array<Array<string | number>>): string {
  if (rows.length === 0) {
    return '<p class="empty">No records for this section in the selected period.</p>';
  }
  return `<table>
    <thead><tr>${headers.map((header) => `<th>${escapeHtml(header)}</th>`).join("")}</tr></thead>
    <tbody>${rows
      .map(
        (row) =>
          `<tr>${row
            .map((cell) => `<td>${escapeHtml(cell)}</td>`)
            .join("")}</tr>`
      )
      .join("")}</tbody>
  </table>`;
}

function kpiHtml(label: string, value: string, hint?: string): string {
  return `<div class="kpi">
    <div class="kpi-label">${escapeHtml(label)}</div>
    <div class="kpi-value">${escapeHtml(value)}</div>
    ${hint ? `<div class="kpi-hint">${escapeHtml(hint)}</div>` : ""}
  </div>`;
}

export function buildReportPrintHtml(report: ReportPayload): string {
  const o = report.overview;
  const summary = report.summary;
  const days = daysBetween(report.range.start, report.range.end);
  const granularity: SalesGranularity = days <= 31 ? "daily" : days <= 120 ? "weekly" : "monthly";
  const salesBuckets =
    granularity === "daily"
      ? report.sales.daily
      : granularity === "weekly"
        ? report.sales.weekly
        : report.sales.monthly;

  const generatedAt = new Date(report.generatedAt).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });

  const salesTable = tableHtml(
    ["Period", "Order value", "Payments received", "Outstanding", "Orders"],
    salesBuckets.map((bucket) => [
      bucket.label,
      formatInr(bucket.orderValue),
      formatInr(bucket.received),
      formatInr(bucket.outstanding),
      bucket.orderCount,
    ])
  );

  const statusTable = tableHtml(
    ["Status", "Orders", "Share"],
    report.orders.ordersByStatus.map((row) => [
      orderStatus(row.status),
      row.count,
      `${row.share}%`,
    ])
  );

  const garmentTable = tableHtml(
    ["Garment", "Orders", "Share", "Order value"],
    report.orders.ordersByGarment.map((row) => [
      row.garmentType,
      row.count,
      `${row.share}%`,
      formatInr(row.revenue),
    ])
  );

  const customerTable = tableHtml(
    ["Customer", "Phone", "Orders", "Completed", "Spent", "Outstanding", "Last order"],
    report.customers.customerHistory.map((row) => [
      row.name,
      row.phone,
      row.orders,
      row.completedOrders,
      formatInr(row.spent),
      formatInr(row.outstanding),
      row.lastOrderDate ? formatShortDate(row.lastOrderDate.slice(0, 10)) : "—",
    ])
  );

  const paymentTable = tableHtml(
    ["Date", "Receipt", "Order", "Customer", "Amount", "Method", "Type"],
    report.payments.collectionHistory.map((row) => [
      formatShortDate(row.paidAt.slice(0, 10)),
      row.receiptNumber,
      row.orderNumber,
      row.customerName,
      formatInr(row.amount),
      methodLabel(row.method),
      row.paymentType,
    ])
  );

  const deliveryTable = tableHtml(
    ["Order", "Customer", "Expected", "Actual", "Status", "Variance"],
    report.deliveries.deliveryRows.map((row) => [
      row.orderNumber,
      row.customerName,
      row.expectedDelivery ? formatShortDate(row.expectedDelivery) : "—",
      row.actualDelivery ? formatShortDate(row.actualDelivery) : "—",
      deliveryStatus(row.status),
      row.varianceDays !== undefined
        ? `${row.varianceDays > 0 ? "+" : ""}${row.varianceDays} days`
        : row.daysUntilDue !== undefined
          ? `${row.daysUntilDue} days until due`
          : "—",
    ])
  );

  const observations = summary.observations
    .map((observation) => `<li>${escapeHtml(observation)}</li>`)
    .join("");

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>Imran Studio Reports - ${escapeHtml(report.rangeLabel)}</title>
<style>
  @page { size: A4; margin: 14mm; }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    color: #101C2C;
    background: #ffffff;
    font-family: "Segoe UI", Arial, Helvetica, sans-serif;
    font-size: 10pt;
    line-height: 1.45;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
  .brand { display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 3px solid #101C2C; padding-bottom: 10px; }
  .brand h1 { margin: 0; font-size: 22pt; letter-spacing: 0.04em; }
  .brand .sub { color: #6b7280; font-size: 9pt; margin-top: 3px; }
  .brand .stamp { text-align: right; font-size: 9pt; color: #4b5563; }
  .period { margin: 12px 0 16px; padding: 10px 12px; background: #f0f5ff; border-left: 4px solid #C6A15B; }
  .period strong { font-size: 11pt; }
  .kpis { display: grid; grid-template-columns: repeat(5, 1fr); gap: 8px; margin-bottom: 16px; }
  .kpi { border: 1px solid #e5e7eb; border-radius: 8px; padding: 8px; background: #fff; }
  .kpi-label { color: #6b7280; font-size: 7.5pt; text-transform: uppercase; letter-spacing: 0.04em; }
  .kpi-value { color: #101C2C; font-size: 13pt; font-weight: 700; margin-top: 3px; }
  .kpi-hint { color: #9ca3af; font-size: 7.5pt; margin-top: 2px; }
  h2 { font-size: 12pt; margin: 18px 0 8px; padding-bottom: 4px; border-bottom: 1px solid #e5e7eb; }
  h3 { font-size: 10.5pt; margin: 12px 0 6px; }
  table { width: 100%; border-collapse: collapse; margin-bottom: 8px; }
  th { background: #101C2C; color: #fff; text-align: left; padding: 5px 6px; font-size: 8pt; font-weight: 600; }
  td { border-bottom: 1px solid #e5e7eb; padding: 5px 6px; font-size: 8.5pt; vertical-align: top; }
  tr:nth-child(even) td { background: #f9fafb; }
  .summary-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
  .panel { border: 1px solid #e5e7eb; border-radius: 8px; padding: 10px; background: #fff; }
  .panel h3 { margin-top: 0; }
  .metric { display: flex; justify-content: space-between; gap: 10px; padding: 3px 0; border-bottom: 1px dashed #e5e7eb; font-size: 9pt; }
  .metric:last-child { border-bottom: none; }
  .observations { margin: 0; padding-left: 16px; }
  .observations li { margin-bottom: 4px; }
  .note { margin-top: 14px; padding: 8px 10px; background: #fdfbf3; border: 1px solid #f0e3b1; font-size: 8.5pt; color: #584917; }
  .empty { color: #6b7280; font-style: italic; }
  .page-break { page-break-before: always; }
  @media print { h2 { page-break-after: avoid; } table { page-break-inside: auto; } tr { page-break-inside: avoid; } }
</style>
</head>
<body>
  <div class="brand">
    <div>
      <h1>IMRAN STUDIO</h1>
      <div class="sub">Smart Tailoring Management System &middot; Reports &amp; Analytics</div>
    </div>
    <div class="stamp">Generated on<br /><strong>${escapeHtml(generatedAt)}</strong></div>
  </div>

  <div class="period">
    <strong>Reporting period: ${escapeHtml(report.rangeLabel)}</strong>
    <div>All figures are calculated from the shared customer, order, payment and delivery records.</div>
  </div>

  <div class="kpis">
    ${kpiHtml("Total Revenue", formatInr(o.totalRevenue), "Order value booked")}
    ${kpiHtml("Payments Received", formatInr(o.totalPaymentsReceived), "Cash collected")}
    ${kpiHtml("Outstanding", formatInr(o.outstandingPayments), "Unpaid order balance")}
    ${kpiHtml("Total Orders", String(o.totalOrders), "In period")}
    ${kpiHtml("Completed Orders", String(o.completedOrders), "Delivered")}
    ${kpiHtml("Active Orders", String(o.activeOrders), "In progress")}
    ${kpiHtml("Cancelled Orders", String(o.cancelledOrders), "In period")}
    ${kpiHtml("Total Customers", String(o.totalCustomers), "All active customers")}
    ${kpiHtml("New Customers", String(o.newCustomers), "Registered in period")}
    ${kpiHtml("Upcoming Deliveries", String(o.upcomingDeliveries), "Scheduled in period")}
  </div>

  <h2>Business Summary</h2>
  <div class="summary-grid">
    <div class="panel">
      <h3>Revenue &amp; Payments</h3>
      <div class="metric"><span>Revenue generated</span><strong>${formatInr(summary.revenueGenerated)}</strong></div>
      <div class="metric"><span>Payments collected</span><strong>${formatInr(summary.paymentsCollected)}</strong></div>
      <div class="metric"><span>Outstanding balance</span><strong>${formatInr(summary.outstandingBalance)}</strong></div>
      <div class="metric"><span>Collection rate</span><strong>${summary.collectionRate}%</strong></div>
    </div>
    <div class="panel">
      <h3>Order Completion</h3>
      <div class="metric"><span>Total orders</span><strong>${summary.orderCompletion.total}</strong></div>
      <div class="metric"><span>Completed</span><strong>${summary.orderCompletion.completed}</strong></div>
      <div class="metric"><span>Active</span><strong>${summary.orderCompletion.active}</strong></div>
      <div class="metric"><span>Cancelled</span><strong>${summary.orderCompletion.cancelled}</strong></div>
      <div class="metric"><span>Completion rate</span><strong>${summary.orderCompletion.rate}%</strong></div>
    </div>
    <div class="panel">
      <h3>Most Popular Garments</h3>
      ${
        summary.mostPopularGarments.length
          ? summary.mostPopularGarments
              .map(
                (garment) =>
                  `<div class="metric"><span>${escapeHtml(garment.garmentType)}</span><strong>${garment.count} orders (${garment.share}%)</strong></div>`
              )
              .join("")
          : '<p class="empty">No non-cancelled garment orders in the period.</p>'
      }
    </div>
    <div class="panel">
      <h3>Delivery Performance</h3>
      <div class="metric"><span>On time</span><strong>${summary.deliveryPerformance.onTime}</strong></div>
      <div class="metric"><span>Delayed</span><strong>${summary.deliveryPerformance.delayed}</strong></div>
      <div class="metric"><span>Overdue</span><strong>${summary.deliveryPerformance.overdue}</strong></div>
      <div class="metric"><span>Upcoming</span><strong>${summary.deliveryPerformance.upcoming}</strong></div>
      <div class="metric"><span>On-time rate</span><strong>${summary.deliveryPerformance.onTimeRate}%</strong></div>
    </div>
  </div>
  <h3>Key Observations</h3>
  <ul class="observations">${observations}</ul>

  <h2>Sales Report (${granularity})</h2>
  ${salesTable}

  <div class="page-break"></div>
  <h2>Order Report</h2>
  <h3>Orders by Status</h3>
  ${statusTable}
  <h3>Orders by Garment</h3>
  ${garmentTable}

  <h2>Customer Report</h2>
  ${customerTable}

  <div class="page-break"></div>
  <h2>Payment Report</h2>
  <div class="summary-grid">
    <div class="panel">
      <h3>Payment Status</h3>
      <div class="metric"><span>Payments received</span><strong>${formatInr(report.payments.totalPaymentsReceived)}</strong></div>
      <div class="metric"><span>Pending payments</span><strong>${formatInr(report.payments.pendingPayments)}</strong></div>
      <div class="metric"><span>Fully paid orders</span><strong>${report.payments.fullyPaidOrders}</strong></div>
      <div class="metric"><span>Partially paid orders</span><strong>${report.payments.partiallyPaidOrders}</strong></div>
      <div class="metric"><span>Unpaid orders</span><strong>${report.payments.unpaidOrders}</strong></div>
    </div>
    <div class="panel">
      <h3>Payments by Method</h3>
      ${
        report.payments.paymentsByMethod.length
          ? report.payments.paymentsByMethod
              .map(
                (row) =>
                  `<div class="metric"><span>${escapeHtml(methodLabel(row.method))} (${row.count})</span><strong>${formatInr(row.amount)}</strong></div>`
              )
              .join("")
          : '<p class="empty">No payments in the period.</p>'
      }
    </div>
  </div>
  <h3>Payment Collection History</h3>
  ${paymentTable}

  <h2>Delivery Performance Report</h2>
  <div class="summary-grid">
    <div class="panel">
      <h3>Delivery Counts</h3>
      <div class="metric"><span>Total scheduled</span><strong>${report.deliveries.totalScheduledDeliveries}</strong></div>
      <div class="metric"><span>Delivered</span><strong>${report.deliveries.deliveredOrders}</strong></div>
      <div class="metric"><span>Overdue</span><strong>${report.deliveries.overdueDeliveries}</strong></div>
      <div class="metric"><span>Upcoming</span><strong>${report.deliveries.upcomingDeliveries}</strong></div>
    </div>
    <div class="panel">
      <h3>Performance</h3>
      <div class="metric"><span>On-time deliveries</span><strong>${report.deliveries.onTimeDeliveries}</strong></div>
      <div class="metric"><span>Delayed deliveries</span><strong>${report.deliveries.delayedDeliveries}</strong></div>
      <div class="metric"><span>On-time rate</span><strong>${report.deliveries.onTimePercentage}%</strong></div>
      <div class="metric"><span>Average delay</span><strong>${report.deliveries.averageDelayDays} days</strong></div>
    </div>
  </div>
  <h3>Delivery Records</h3>
  ${deliveryTable}

  <div class="note">
    <strong>How to read this report:</strong> Revenue is the value of non-cancelled orders booked in the period.
    Payments received is cash collected in the period, which may include payments for orders booked earlier.
    Outstanding is the unpaid balance of orders booked in the period. Delivery performance uses actual delivery
    records and only schedules whose expected delivery date falls inside the reporting period.
  </div>
</body>
</html>`;
}

export function printReport(report: ReportPayload): void {
  const html = buildReportPrintHtml(report);
  const iframe = document.createElement("iframe");
  iframe.setAttribute("aria-hidden", "true");
  iframe.style.position = "fixed";
  iframe.style.right = "0";
  iframe.style.bottom = "0";
  iframe.style.width = "0";
  iframe.style.height = "0";
  iframe.style.border = "0";
  document.body.appendChild(iframe);

  const frameWindow = iframe.contentWindow;
  const frameDocument = frameWindow?.document;
  if (!frameWindow || !frameDocument) {
    iframe.remove();
    return;
  }

  frameDocument.open();
  frameDocument.write(html);
  frameDocument.close();

  const cleanup = () => {
    window.setTimeout(() => iframe.remove(), 800);
  };

  window.setTimeout(() => {
    frameWindow.focus();
    frameWindow.print();
    cleanup();
  }, 250);
}
