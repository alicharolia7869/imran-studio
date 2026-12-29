import { buildReport, getDateRange, formatRangeLabel } from "../src/lib/report-analytics";
import { buildReportPrintHtml, buildCsvContent } from "../src/lib/report-export";
import { orders, payments, customers } from "../src/data/mockData";

let failures = 0;
function check(label: string, actual: unknown, expected: unknown) {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  if (!ok) failures += 1;
  console.log(
    `${ok ? "PASS" : "FAIL"}  ${label}: ${JSON.stringify(actual)}${
      ok ? "" : ` (expected ${JSON.stringify(expected)})`
    }`
  );
}

const yearRange = getDateRange("thisYear");
const report = buildReport({ orders, payments, customers }, yearRange);

const inRange = (value: string) => {
  const key = new Date(value);
  return key >= new Date(yearRange.start) && key <= new Date(`${yearRange.end}T23:59:59.999`);
};
const periodOrders = orders.filter((order) => inRange(order.createdAt));
const nonCancelledOrders = periodOrders.filter((order) => order.status !== "cancelled");
const periodPayments = payments.filter((payment) => inRange(payment.paidAt) && !payment.isRefunded);
const paidByOrder = new Map<string, number>();
for (const payment of payments) {
  if (payment.isRefunded) continue;
  paidByOrder.set(payment.orderId, (paidByOrder.get(payment.orderId) ?? 0) + payment.amount);
}
const expectedRevenue = nonCancelledOrders.reduce((sum, order) => sum + order.totalAmount, 0);
const expectedReceived = periodPayments.reduce((sum, payment) => sum + payment.amount, 0);
const expectedOutstanding = nonCancelledOrders.reduce(
  (sum, order) => sum + Math.max(0, order.totalAmount - (paidByOrder.get(order.id) ?? 0)),
  0
);

console.log("Range:", yearRange, formatRangeLabel(yearRange));

check("total revenue (non-cancelled order value)", report.overview.totalRevenue, expectedRevenue);
check("payments received", report.overview.totalPaymentsReceived, expectedReceived);
check("outstanding", report.overview.outstandingPayments, expectedOutstanding);
check("total orders", report.overview.totalOrders, periodOrders.length);
check(
  "completed orders",
  report.overview.completedOrders,
  periodOrders.filter((order) => order.status === "delivered").length
);
check(
  "active orders",
  report.overview.activeOrders,
  periodOrders.filter((order) => order.status !== "delivered" && order.status !== "cancelled").length
);
check(
  "cancelled orders",
  report.overview.cancelledOrders,
  periodOrders.filter((order) => order.status === "cancelled").length
);
check("total customers", report.overview.totalCustomers, customers.filter((c) => c.isActive !== false).length);

let fullyPaid = 0;
let partiallyPaid = 0;
let unpaid = 0;
for (const order of nonCancelledOrders) {
  if (order.totalAmount <= 0) continue;
  const paid = paidByOrder.get(order.id) ?? 0;
  if (paid >= order.totalAmount - 0.01) fullyPaid += 1;
  else if (paid > 0.01) partiallyPaid += 1;
  else unpaid += 1;
}
check("fully paid orders", report.payments.fullyPaidOrders, fullyPaid);
check("partially paid orders", report.payments.partiallyPaidOrders, partiallyPaid);
check("unpaid orders", report.payments.unpaidOrders, unpaid);

const ordersPerCustomer = new Map<string, number>();
for (const order of periodOrders) {
  ordersPerCustomer.set(order.customerId, (ordersPerCustomer.get(order.customerId) ?? 0) + 1);
}
check(
  "repeat customers",
  report.customers.repeatCustomers,
  [...ordersPerCustomer.values()].filter((count) => count > 1).length
);
check(
  "customers with active orders",
  report.customers.customersWithActiveOrders,
  new Set(
    nonCancelledOrders
      .filter((order) => order.status !== "delivered")
      .map((order) => order.customerId)
  ).size
);

// Delivery buckets must partition the scheduled deliveries.
check(
  "delivery buckets partition scheduled deliveries",
  report.deliveries.onTimeDeliveries +
    report.deliveries.delayedDeliveries +
    report.deliveries.overdueDeliveries +
    report.deliveries.upcomingDeliveries,
  report.deliveries.totalScheduledDeliveries
);
check(
  "on-time + delayed equals completed schedules",
  report.deliveries.onTimeDeliveries + report.deliveries.delayedDeliveries,
  report.deliveries.deliveryRows.filter(
    (row) => row.status === "on_time" || row.status === "delayed"
  ).length
);
check(
  "delivered orders counted",
  report.deliveries.deliveredOrders,
  periodOrders.filter((order) => order.status === "delivered").length
);

const monthlyOrderValue = report.sales.monthly.reduce((sum, bucket) => sum + bucket.orderValue, 0);
const monthlyReceived = report.sales.monthly.reduce((sum, bucket) => sum + bucket.received, 0);
const monthlyOutstanding = report.sales.monthly.reduce((sum, bucket) => sum + bucket.outstanding, 0);
check("monthly buckets sum to revenue", Math.round(monthlyOrderValue), expectedRevenue);
check("monthly buckets sum to received", Math.round(monthlyReceived), expectedReceived);
check("monthly buckets sum to outstanding", Math.round(monthlyOutstanding), expectedOutstanding);
check("monthly bucket count for year", report.sales.monthly.length, 12);
check("yearly bucket count", report.sales.yearly.length, 1);
check("sales order count", report.sales.orderCount, nonCancelledOrders.length);
check("sales payment count", report.sales.paymentCount, periodPayments.length);

const deduped = buildReport(
  {
    orders: [...orders, ...orders],
    payments: [...payments, ...payments],
    customers: [...customers, ...customers],
  },
  yearRange
);
check("duplicate orders ignored", deduped.overview.totalOrders, periodOrders.length);
check("duplicate payments ignored", deduped.overview.totalPaymentsReceived, expectedReceived);

const todayRange = getDateRange("today");
const today = buildReport({ orders, payments, customers }, todayRange);
const todayKey = todayRange.start;
check(
  "today orders",
  today.overview.totalOrders,
  orders.filter((order) => order.createdAt.slice(0, 10) === todayKey).length
);
check(
  "today payments",
  today.overview.totalPaymentsReceived,
  payments
    .filter((payment) => !payment.isRefunded && payment.paidAt.slice(0, 10) === todayKey)
    .reduce((sum, payment) => sum + payment.amount, 0)
);

const last30 = buildReport({ orders, payments, customers }, getDateRange("last30"));
const last30Manual = orders.filter(
  (order) => new Date(order.createdAt) >= new Date(Date.now() - 30 * 86400000)
).length;
check("last30 order count matches manual", last30.overview.totalOrders, last30Manual);

const custom = getDateRange("custom", "2026-12-10", "2026-12-01");
check("custom range swaps inverted dates", custom, { start: "2026-12-01", end: "2026-12-10" });

const cancelledOrder = {
  id: "ord_test_cancelled",
  orderNumber: "IMR-TEST-CANCEL",
  customerId: customers[0].id,
  garmentType: "Men's Suit",
  status: "cancelled" as const,
  expectedDelivery: "2026-06-01",
  totalAmount: 50000,
  createdAt: `${todayKey}T10:00:00.000Z`,
  depositAmount: 0,
  totalPaid: 0,
  outstanding: 0,
  paymentStatus: "unpaid" as const,
  updatedAt: `${todayKey}T10:00:00.000Z`,
};
const refundedPayment = {
  id: "pay_test_refund",
  orderId: orders[0].id,
  orderNumber: orders[0].orderNumber,
  customerName: "Test Customer",
  amount: 9000,
  method: "cash" as const,
  paymentType: "refund" as const,
  paidAt: `${todayKey}T10:00:00.000Z`,
  receiptNumber: "RCP-TEST-REFUND",
  isRefunded: true,
};

const withCancelled = buildReport(
  {
    orders: [...orders, cancelledOrder],
    payments: [...payments, refundedPayment],
    customers,
  },
  yearRange
);
check("cancelled order excluded from revenue", withCancelled.overview.totalRevenue, expectedRevenue);
check("cancelled order still counted as an order", withCancelled.overview.totalOrders, periodOrders.length + 1);
check(
  "cancelled order counted as cancelled",
  withCancelled.overview.cancelledOrders,
  periodOrders.filter((order) => order.status === "cancelled").length + 1
);
check("refunded payment excluded from collections", withCancelled.overview.totalPaymentsReceived, expectedReceived);
check("refunded payment excluded from order paid total", withCancelled.payments.fullyPaidOrders, fullyPaid);
check("cancelled order excluded from outstanding", withCancelled.overview.outstandingPayments, expectedOutstanding);
check(
  "cancelled order excluded from garment mix",
  withCancelled.orders.ordersByGarment.reduce((sum, garment) => sum + garment.count, 0),
  nonCancelledOrders.length
);

check(
  "garment ranking sorted",
  report.orders.ordersByGarment.every((garment, index, array) => index === 0 || array[index - 1].count >= garment.count),
  true
);
check("most ordered garment exists", Boolean(report.orders.mostOrderedGarments[0]?.garmentType), true);
check("observations generated", report.summary.observations.length >= 4, true);

const printHtml = buildReportPrintHtml(report);
check("print document branded", printHtml.includes("IMRAN STUDIO"), true);
check("print document reports period", printHtml.includes(formatRangeLabel(yearRange)), true);
check("print document has summary", printHtml.includes("Key Observations"), true);
check("print document has no undefined values", printHtml.includes("undefined"), false);
check("print document has no NaN values", printHtml.includes("NaN"), false);

const csv = buildCsvContent(
  ["Name", "Note", "Amount"],
  [['Ahmed "AK" Khan', "Line1\nLine2, extra", 500]]
);
check(
  "csv escaping is RFC-compliant",
  csv,
  '"Name","Note","Amount"\r\n"Ahmed ""AK"" Khan","Line1\nLine2, extra","500"'
);

console.log(failures === 0 ? "\nAll checks passed." : `\n${failures} check(s) failed.`);
process.exit(failures === 0 ? 0 : 1);
