/**
 * Report analytics engine.
 *
 * Pure, dependency-free calculations used by the Reports & Analytics module.
 * The engine never mutates its inputs and de-duplicates records by id so a
 * record can never be counted twice.
 *
 * Revenue and payments are deliberately treated as different concepts:
 * - Order value (revenue) is based on orders booked in the selected period.
 * - Payments received is cash collected in the selected period.
 * - Outstanding is the unpaid balance of orders booked in the selected period.
 */

export type DateRangePreset =
  | "today"
  | "last7"
  | "last30"
  | "thisMonth"
  | "lastMonth"
  | "thisYear"
  | "custom";

export interface DateRange {
  start: string; // YYYY-MM-DD
  end: string; // YYYY-MM-DD
}

export type SalesGranularity = "daily" | "weekly" | "monthly" | "yearly";

export type ReportPaymentStatus = "paid" | "partial" | "unpaid";

export type ReportDeliveryStatus = "on_time" | "delayed" | "overdue" | "upcoming";

export interface ReportOrderInput {
  id: string;
  orderNumber: string;
  customerId: string;
  garmentType: string;
  status: string;
  expectedDelivery: string;
  actualDelivery?: string;
  totalAmount: number;
  createdAt: string;
  updatedAt?: string;
}

export interface ReportPaymentInput {
  id: string;
  orderId: string;
  orderNumber?: string;
  customerName?: string;
  amount: number;
  method: string;
  paymentType: string;
  paidAt: string;
  receiptNumber?: string;
  transactionReference?: string;
  isRefunded?: boolean;
}

export interface ReportCustomerInput {
  id: string;
  fullName: string;
  phone: string;
  email?: string;
  city?: string;
  isActive?: boolean;
  createdAt: string;
}

export interface ReportDeliveryInput {
  id: string;
  orderId: string;
  expectedDelivery?: string;
  actualDelivery?: string;
  status?: string;
  createdAt?: string;
}

export interface ReportDataInput {
  orders: ReportOrderInput[];
  payments: ReportPaymentInput[];
  customers: ReportCustomerInput[];
  deliveries?: ReportDeliveryInput[];
}

export interface SalesBucket {
  key: string;
  label: string;
  shortLabel: string;
  start: string;
  end: string;
  orderValue: number;
  received: number;
  outstanding: number;
  orderCount: number;
  paymentCount: number;
}

export interface SalesReport {
  totalOrderValue: number;
  amountReceived: number;
  outstandingBalance: number;
  orderCount: number;
  paymentCount: number;
  daily: SalesBucket[];
  weekly: SalesBucket[];
  monthly: SalesBucket[];
  yearly: SalesBucket[];
}

export interface OrderStatusCount {
  status: string;
  count: number;
  share: number;
}

export interface GarmentCount {
  garmentType: string;
  count: number;
  revenue: number;
  share: number;
}

export interface OrderRow {
  id: string;
  orderNumber: string;
  customerName: string;
  customerPhone?: string;
  garmentType: string;
  status: string;
  createdAt: string;
  expectedDelivery: string;
  actualDelivery?: string;
  totalAmount: number;
  totalPaid: number;
  outstanding: number;
  paymentStatus: ReportPaymentStatus;
}

export interface OrderReport {
  totalOrders: number;
  completedOrders: number;
  activeOrders: number;
  cancelledOrders: number;
  nonCancelledOrders: number;
  completionRate: number;
  averageOrderValue: number;
  ordersByStatus: OrderStatusCount[];
  ordersByGarment: GarmentCount[];
  mostOrderedGarments: GarmentCount[];
  orderRows: OrderRow[];
}

export interface CustomerHistoryRow {
  id: string;
  name: string;
  phone: string;
  city?: string;
  orders: number;
  completedOrders: number;
  activeOrders: number;
  cancelledOrders: number;
  spent: number;
  paid: number;
  outstanding: number;
  lastOrderDate?: string;
  isRepeat: boolean;
  registeredAt: string;
}

export interface CustomerReport {
  totalCustomers: number;
  newCustomers: number;
  customersWithActiveOrders: number;
  customersWithCompletedOrders: number;
  repeatCustomers: number;
  repeatRate: number;
  customerHistory: CustomerHistoryRow[];
}

export interface PaymentMethodTotal {
  method: string;
  count: number;
  amount: number;
  share: number;
}

export interface PaymentHistoryRow {
  id: string;
  receiptNumber: string;
  customerName: string;
  orderNumber: string;
  amount: number;
  method: string;
  paymentType: string;
  paidAt: string;
  transactionReference?: string;
}

export interface PaymentReport {
  totalPaymentsReceived: number;
  pendingPayments: number;
  fullyPaidOrders: number;
  partiallyPaidOrders: number;
  unpaidOrders: number;
  averagePayment: number;
  collectionRate: number;
  paymentsByMethod: PaymentMethodTotal[];
  collectionHistory: PaymentHistoryRow[];
}

export interface DeliveryRow {
  id: string;
  orderNumber: string;
  customerName: string;
  customerPhone?: string;
  expectedDelivery: string;
  actualDelivery?: string;
  status: ReportDeliveryStatus;
  varianceDays?: number;
  daysUntilDue?: number;
  garmentType: string;
  totalAmount: number;
}

export interface DeliveryPerformancePoint {
  name: string;
  value: number;
  fill: string;
}

export interface DeliveryReport {
  totalScheduledDeliveries: number;
  deliveredOrders: number;
  overdueDeliveries: number;
  upcomingDeliveries: number;
  onTimeDeliveries: number;
  delayedDeliveries: number;
  onTimePercentage: number;
  averageDelayDays: number;
  maxDelayDays: number;
  performance: DeliveryPerformancePoint[];
  deliveryRows: DeliveryRow[];
}

export interface OverviewReport {
  totalRevenue: number;
  totalPaymentsReceived: number;
  outstandingPayments: number;
  totalOrders: number;
  completedOrders: number;
  activeOrders: number;
  cancelledOrders: number;
  totalCustomers: number;
  newCustomers: number;
  upcomingDeliveries: number;
  overdueDeliveries: number;
  collectionRate: number;
  completionRate: number;
  averageOrderValue: number;
}

export interface BusinessSummary {
  revenueGenerated: number;
  paymentsCollected: number;
  outstandingBalance: number;
  collectionRate: number;
  mostPopularGarments: GarmentCount[];
  orderCompletion: {
    total: number;
    completed: number;
    active: number;
    cancelled: number;
    rate: number;
  };
  deliveryPerformance: {
    onTime: number;
    delayed: number;
    overdue: number;
    upcoming: number;
    onTimeRate: number;
    averageDelayDays: number;
  };
  observations: string[];
}

export interface ReportPayload {
  range: DateRange;
  rangeLabel: string;
  generatedAt: string;
  overview: OverviewReport;
  sales: SalesReport;
  orders: OrderReport;
  customers: CustomerReport;
  payments: PaymentReport;
  deliveries: DeliveryReport;
  summary: BusinessSummary;
}

export const DATE_RANGE_PRESETS: Array<{ value: DateRangePreset; label: string }> = [
  { value: "today", label: "Today" },
  { value: "last7", label: "Last 7 Days" },
  { value: "last30", label: "Last 30 Days" },
  { value: "thisMonth", label: "This Month" },
  { value: "lastMonth", label: "Last Month" },
  { value: "thisYear", label: "This Year" },
  { value: "custom", label: "Custom Range" },
];

const MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTHS_LONG = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
const STATUS_ORDER = ["draft", "confirmed", "in_progress", "ready", "delivered", "cancelled"];

const inrFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

export function formatInr(amount: number): string {
  return inrFormatter.format(Number.isFinite(amount) ? amount : 0);
}

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

export function dateToKey(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Normalise any stored date value to a local YYYY-MM-DD key. */
export function dateKey(value: string | Date | undefined | null): string {
  if (!value) return "";
  if (typeof value === "string") {
    const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
    if (match) return `${match[1]}-${match[2]}-${match[3]}`;
  }
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return dateToKey(date);
}

/** Parse YYYY-MM-DD at local noon to avoid DST edge cases. */
export function parseDateKey(key: string): Date {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(year, (month || 1) - 1, day || 1, 12, 0, 0, 0);
}

function utcDay(key: string): number {
  const [year, month, day] = key.split("-").map(Number);
  return Date.UTC(year, (month || 1) - 1, day || 1);
}

export function daysBetween(startKey: string, endKey: string): number {
  if (!startKey || !endKey) return 0;
  return Math.round((utcDay(endKey) - utcDay(startKey)) / 86400000);
}

export function addDays(key: string, days: number): string {
  const date = parseDateKey(key);
  date.setDate(date.getDate() + days);
  return dateToKey(date);
}

export function startOfWeekKey(key: string): string {
  const date = parseDateKey(key);
  const diff = (date.getDay() + 6) % 7; // Monday = 0
  date.setDate(date.getDate() - diff);
  return dateToKey(date);
}

export function isDateKeyInRange(key: string, range: DateRange): boolean {
  if (!key) return false;
  return key >= range.start && key <= range.end;
}

export function isTimestampInRange(value: string | undefined | null, range: DateRange): boolean {
  return isDateKeyInRange(dateKey(value), range);
}

export function getDateRange(
  preset: DateRangePreset,
  customStart?: string,
  customEnd?: string,
  now: Date = new Date()
): DateRange {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12, 0, 0, 0);
  const todayKey = dateToKey(today);

  switch (preset) {
    case "today":
      return { start: todayKey, end: todayKey };
    case "last7": {
      return { start: addDays(todayKey, -6), end: todayKey };
    }
    case "last30": {
      return { start: addDays(todayKey, -29), end: todayKey };
    }
    case "thisMonth": {
      const start = new Date(now.getFullYear(), now.getMonth(), 1, 12, 0, 0, 0);
      const end = new Date(now.getFullYear(), now.getMonth() + 1, 0, 12, 0, 0, 0);
      return { start: dateToKey(start), end: dateToKey(end) };
    }
    case "lastMonth": {
      const start = new Date(now.getFullYear(), now.getMonth() - 1, 1, 12, 0, 0, 0);
      const end = new Date(now.getFullYear(), now.getMonth(), 0, 12, 0, 0, 0);
      return { start: dateToKey(start), end: dateToKey(end) };
    }
    case "thisYear": {
      const start = new Date(now.getFullYear(), 0, 1, 12, 0, 0, 0);
      const end = new Date(now.getFullYear(), 11, 31, 12, 0, 0, 0);
      return { start: dateToKey(start), end: dateToKey(end) };
    }
    case "custom":
    default: {
      const start = customStart && /^\d{4}-\d{2}-\d{2}$/.test(customStart) ? customStart : todayKey;
      const end = customEnd && /^\d{4}-\d{2}-\d{2}$/.test(customEnd) ? customEnd : todayKey;
      return start <= end ? { start, end } : { start: end, end: start };
    }
  }
}

export function formatShortDate(key: string, includeYear = true): string {
  if (!key) return "—";
  const [year, month, day] = key.split("-").map(Number);
  if (!year || !month || !day) return "—";
  return includeYear ? `${day} ${MONTHS_SHORT[month - 1]} ${year}` : `${day} ${MONTHS_SHORT[month - 1]}`;
}

export function formatRangeLabel(range: DateRange): string {
  const start = parseDateKey(range.start);
  const end = parseDateKey(range.end);

  if (range.start === range.end) {
    return `${start.getDate()} ${MONTHS_LONG[start.getMonth()]} ${start.getFullYear()}`;
  }

  if (start.getFullYear() === end.getFullYear() && start.getMonth() === end.getMonth()) {
    return `${start.getDate()}–${end.getDate()} ${MONTHS_LONG[end.getMonth()]} ${end.getFullYear()}`;
  }

  if (start.getFullYear() === end.getFullYear()) {
    return `${start.getDate()} ${MONTHS_SHORT[start.getMonth()]} – ${end.getDate()} ${MONTHS_SHORT[end.getMonth()]} ${end.getFullYear()}`;
  }

  return `${start.getDate()} ${MONTHS_SHORT[start.getMonth()]} ${start.getFullYear()} – ${end.getDate()} ${MONTHS_SHORT[end.getMonth()]} ${end.getFullYear()}`;
}

export function formatBucketLabel(key: string, granularity: SalesGranularity): string {
  const date = parseDateKey(key);
  switch (granularity) {
    case "daily":
      return `${date.getDate()} ${MONTHS_SHORT[date.getMonth()]} ${date.getFullYear()}`;
    case "weekly":
      return `Week of ${date.getDate()} ${MONTHS_SHORT[date.getMonth()]} ${date.getFullYear()}`;
    case "monthly":
      return `${MONTHS_LONG[date.getMonth()]} ${date.getFullYear()}`;
    case "yearly":
      return String(date.getFullYear());
  }
}

function formatBucketShortLabel(key: string, granularity: SalesGranularity): string {
  const date = parseDateKey(key);
  switch (granularity) {
    case "daily":
      return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}`;
    case "weekly":
      return `${date.getDate()} ${MONTHS_SHORT[date.getMonth()]}`;
    case "monthly":
      return MONTHS_SHORT[date.getMonth()];
    case "yearly":
      return String(date.getFullYear());
  }
}

function bucketKeyForDate(key: string, granularity: SalesGranularity): string {
  switch (granularity) {
    case "daily":
      return key;
    case "weekly":
      return startOfWeekKey(key);
    case "monthly":
      return key.slice(0, 7);
    case "yearly":
      return key.slice(0, 4);
  }
}

interface BucketSeed {
  key: string;
  start: string;
  end: string;
}

function buildBucketSeeds(range: DateRange, granularity: SalesGranularity): BucketSeed[] {
  const seeds: BucketSeed[] = [];
  const rangeStart = parseDateKey(range.start);
  const rangeEnd = parseDateKey(range.end);

  if (granularity === "daily") {
    const cursor = new Date(rangeStart);
    while (cursor <= rangeEnd) {
      const key = dateToKey(cursor);
      seeds.push({ key, start: key, end: key });
      cursor.setDate(cursor.getDate() + 1);
    }
    return seeds;
  }

  if (granularity === "weekly") {
    let cursor = parseDateKey(startOfWeekKey(range.start));
    while (cursor <= rangeEnd) {
      const weekStart = dateToKey(cursor);
      const weekEnd = addDays(weekStart, 6);
      seeds.push({
        key: weekStart,
        start: weekStart > range.start ? weekStart : range.start,
        end: weekEnd < range.end ? weekEnd : range.end,
      });
      cursor = parseDateKey(addDays(weekStart, 7));
    }
    return seeds;
  }

  if (granularity === "monthly") {
    let cursor = new Date(rangeStart.getFullYear(), rangeStart.getMonth(), 1, 12, 0, 0, 0);
    while (cursor <= rangeEnd) {
      const monthStart = dateToKey(cursor);
      const monthEnd = dateToKey(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0, 12, 0, 0, 0));
      seeds.push({
        key: monthStart.slice(0, 7),
        start: monthStart > range.start ? monthStart : range.start,
        end: monthEnd < range.end ? monthEnd : range.end,
      });
      cursor = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1, 12, 0, 0, 0);
    }
    return seeds;
  }

  let cursor = new Date(rangeStart.getFullYear(), 0, 1, 12, 0, 0, 0);
  while (cursor <= rangeEnd) {
    const yearStart = dateToKey(cursor);
    const yearEnd = dateToKey(new Date(cursor.getFullYear(), 11, 31, 12, 0, 0, 0));
    seeds.push({
      key: yearStart.slice(0, 4),
      start: yearStart > range.start ? yearStart : range.start,
      end: yearEnd < range.end ? yearEnd : range.end,
    });
    cursor = new Date(cursor.getFullYear() + 1, 0, 1, 12, 0, 0, 0);
  }
  return seeds;
}

function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function percent(part: number, total: number): number {
  if (!total) return 0;
  return round2((part / total) * 100);
}

function uniqueById<T extends { id: string }>(items: T[]): T[] {
  const seen = new Set<string>();
  const result: T[] = [];
  for (const item of items) {
    if (!item || !item.id || seen.has(item.id)) continue;
    seen.add(item.id);
    result.push(item);
  }
  return result;
}

function statusIsActive(status: string): boolean {
  return status !== "delivered" && status !== "cancelled";
}

function paymentState(totalAmount: number, totalPaid: number): ReportPaymentStatus {
  if (totalAmount <= 0) return "unpaid";
  if (totalPaid >= totalAmount - 0.01) return "paid";
  if (totalPaid > 0.01) return "partial";
  return "unpaid";
}

function buildSalesSeries(
  granularity: SalesGranularity,
  range: DateRange,
  revenueOrders: ReportOrderInput[],
  periodPayments: ReportPaymentInput[],
  getOutstanding: (order: ReportOrderInput) => number
): SalesBucket[] {
  const seeds = buildBucketSeeds(range, granularity);
  const buckets = seeds.map<SalesBucket>((seed) => ({
    ...seed,
    label: formatBucketLabel(seed.key, granularity),
    shortLabel: formatBucketShortLabel(seed.key, granularity),
    orderValue: 0,
    received: 0,
    outstanding: 0,
    orderCount: 0,
    paymentCount: 0,
  }));

  const byKey = new Map(buckets.map((bucket) => [bucket.key, bucket]));

  for (const order of revenueOrders) {
    const bucket = byKey.get(bucketKeyForDate(dateKey(order.createdAt), granularity));
    if (!bucket) continue;
    bucket.orderValue += order.totalAmount;
    bucket.outstanding += getOutstanding(order);
    bucket.orderCount += 1;
  }

  for (const payment of periodPayments) {
    const bucket = byKey.get(bucketKeyForDate(dateKey(payment.paidAt), granularity));
    if (!bucket) continue;
    bucket.received += payment.amount;
    bucket.paymentCount += 1;
  }

  return buckets.map((bucket) => ({
    ...bucket,
    orderValue: round2(bucket.orderValue),
    received: round2(bucket.received),
    outstanding: round2(bucket.outstanding),
  }));
}

/**
 * Build every report section from the shared application records.
 */
export function buildReport(
  data: ReportDataInput,
  range: DateRange,
  now: Date = new Date()
): ReportPayload {
  const orders = uniqueById(data.orders ?? []);
  const payments = uniqueById(data.payments ?? []);
  const customers = uniqueById(data.customers ?? []);
  const deliveries = uniqueById(data.deliveries ?? []);

  const customerById = new Map(customers.map((customer) => [customer.id, customer]));
  const orderById = new Map(orders.map((order) => [order.id, order]));

  const paidByOrder = new Map<string, number>();
  for (const payment of payments) {
    if (payment.isRefunded) continue;
    if (!orderById.has(payment.orderId)) continue;
    paidByOrder.set(payment.orderId, (paidByOrder.get(payment.orderId) ?? 0) + payment.amount);
  }

  const getPaid = (order: ReportOrderInput) => round2(paidByOrder.get(order.id) ?? 0);
  const getOutstanding = (order: ReportOrderInput) =>
    Math.max(0, round2(order.totalAmount - (paidByOrder.get(order.id) ?? 0)));

  const periodOrders = orders.filter((order) => isTimestampInRange(order.createdAt, range));
  const revenueOrders = periodOrders.filter((order) => order.status !== "cancelled");
  const periodPayments = payments.filter(
    (payment) => !payment.isRefunded && isTimestampInRange(payment.paidAt, range)
  );
  const activeCustomers = customers.filter((customer) => customer.isActive !== false);

  const totalRevenue = round2(revenueOrders.reduce((sum, order) => sum + order.totalAmount, 0));
  const totalPaymentsReceived = round2(periodPayments.reduce((sum, payment) => sum + payment.amount, 0));
  const outstandingPayments = round2(
    revenueOrders.reduce((sum, order) => sum + getOutstanding(order), 0)
  );
  const collectedAgainstPeriodOrders = round2(
    revenueOrders.reduce((sum, order) => sum + Math.min(getPaid(order), order.totalAmount), 0)
  );

  const completedOrders = periodOrders.filter((order) => order.status === "delivered").length;
  const cancelledOrders = periodOrders.filter((order) => order.status === "cancelled").length;
  const activeOrders = periodOrders.filter((order) => statusIsActive(order.status)).length;
  const nonCancelledOrders = revenueOrders.length;

  const completionRate = percent(completedOrders, nonCancelledOrders);
  const averageOrderValue = nonCancelledOrders ? round2(totalRevenue / nonCancelledOrders) : 0;
  const collectionRate = percent(collectedAgainstPeriodOrders, totalRevenue);

  // ---------- Sales ----------
  const daily = buildSalesSeries("daily", range, revenueOrders, periodPayments, getOutstanding);
  const weekly = buildSalesSeries("weekly", range, revenueOrders, periodPayments, getOutstanding);
  const monthly = buildSalesSeries("monthly", range, revenueOrders, periodPayments, getOutstanding);
  const yearly = buildSalesSeries("yearly", range, revenueOrders, periodPayments, getOutstanding);

  const sales: SalesReport = {
    totalOrderValue: totalRevenue,
    amountReceived: totalPaymentsReceived,
    outstandingBalance: outstandingPayments,
    orderCount: revenueOrders.length,
    paymentCount: periodPayments.length,
    daily,
    weekly,
    monthly,
    yearly,
  };

  // ---------- Orders ----------
  const ordersByStatus: OrderStatusCount[] = STATUS_ORDER.map((status) => {
    const count = periodOrders.filter((order) => order.status === status).length;
    return { status, count, share: percent(count, periodOrders.length) };
  });

  const garmentMap = new Map<string, { count: number; revenue: number }>();
  for (const order of revenueOrders) {
    const current = garmentMap.get(order.garmentType) ?? { count: 0, revenue: 0 };
    current.count += 1;
    current.revenue += order.totalAmount;
    garmentMap.set(order.garmentType, current);
  }
  const ordersByGarment: GarmentCount[] = Array.from(garmentMap.entries())
    .map(([garmentType, value]) => ({
      garmentType,
      count: value.count,
      revenue: round2(value.revenue),
      share: percent(value.count, revenueOrders.length),
    }))
    .sort((a, b) => b.count - a.count || b.revenue - a.revenue || a.garmentType.localeCompare(b.garmentType));

  const orderRows: OrderRow[] = periodOrders
    .map((order) => {
      const customer = customerById.get(order.customerId);
      const totalPaid = getPaid(order);
      return {
        id: order.id,
        orderNumber: order.orderNumber,
        customerName: customer?.fullName || "Unknown Customer",
        customerPhone: customer?.phone,
        garmentType: order.garmentType,
        status: order.status,
        createdAt: order.createdAt,
        expectedDelivery: order.expectedDelivery,
        actualDelivery: order.actualDelivery,
        totalAmount: round2(order.totalAmount),
        totalPaid,
        outstanding: getOutstanding(order),
        paymentStatus: paymentState(order.totalAmount, totalPaid),
      };
    })
    .sort((a, b) => (dateKey(b.createdAt) > dateKey(a.createdAt) ? 1 : -1));

  const orderReport: OrderReport = {
    totalOrders: periodOrders.length,
    completedOrders,
    activeOrders,
    cancelledOrders,
    nonCancelledOrders,
    completionRate,
    averageOrderValue,
    ordersByStatus,
    ordersByGarment,
    mostOrderedGarments: ordersByGarment.slice(0, 5),
    orderRows,
  };

  // ---------- Customers ----------
  const newCustomers = activeCustomers.filter((customer) =>
    isTimestampInRange(customer.createdAt, range)
  ).length;

  const customerHistory: CustomerHistoryRow[] = activeCustomers
    .map<CustomerHistoryRow | null>((customer) => {
      const customerOrders = periodOrders.filter((order) => order.customerId === customer.id);
      if (customerOrders.length === 0) return null;

      const revenueCustomerOrders = customerOrders.filter((order) => order.status !== "cancelled");
      const spent = round2(revenueCustomerOrders.reduce((sum, order) => sum + order.totalAmount, 0));
      const paid = round2(
        revenueCustomerOrders.reduce(
          (sum, order) => sum + Math.min(getPaid(order), order.totalAmount),
          0
        )
      );
      const outstanding = round2(
        revenueCustomerOrders.reduce((sum, order) => sum + getOutstanding(order), 0)
      );
      const lastOrderDate = customerOrders
        .map((order) => order.createdAt)
        .sort((a, b) => (a > b ? -1 : 1))[0];

      return {
        id: customer.id,
        name: customer.fullName,
        phone: customer.phone,
        city: customer.city,
        orders: customerOrders.length,
        completedOrders: customerOrders.filter((order) => order.status === "delivered").length,
        activeOrders: customerOrders.filter((order) => statusIsActive(order.status)).length,
        cancelledOrders: customerOrders.filter((order) => order.status === "cancelled").length,
        spent,
        paid,
        outstanding,
        lastOrderDate,
        isRepeat: customerOrders.length > 1,
        registeredAt: customer.createdAt,
      };
    })
    .filter((row): row is CustomerHistoryRow => row !== null)
    .sort((a, b) => b.spent - a.spent || a.name.localeCompare(b.name));

  const repeatCustomers = customerHistory.filter((customer) => customer.isRepeat).length;

  const customerReport: CustomerReport = {
    totalCustomers: activeCustomers.length,
    newCustomers,
    customersWithActiveOrders: customerHistory.filter((customer) => customer.activeOrders > 0).length,
    customersWithCompletedOrders: customerHistory.filter((customer) => customer.completedOrders > 0)
      .length,
    repeatCustomers,
    repeatRate: percent(repeatCustomers, customerHistory.length),
    customerHistory,
  };

  // ---------- Payments ----------
  let fullyPaidOrders = 0;
  let partiallyPaidOrders = 0;
  let unpaidOrders = 0;
  for (const order of revenueOrders) {
    if (order.totalAmount <= 0) continue;
    const state = paymentState(order.totalAmount, getPaid(order));
    if (state === "paid") fullyPaidOrders += 1;
    else if (state === "partial") partiallyPaidOrders += 1;
    else unpaidOrders += 1;
  }

  const methodMap = new Map<string, { count: number; amount: number }>();
  for (const payment of periodPayments) {
    const current = methodMap.get(payment.method) ?? { count: 0, amount: 0 };
    current.count += 1;
    current.amount += payment.amount;
    methodMap.set(payment.method, current);
  }

  const paymentsByMethod: PaymentMethodTotal[] = Array.from(methodMap.entries())
    .map(([method, value]) => ({
      method,
      count: value.count,
      amount: round2(value.amount),
      share: percent(value.amount, totalPaymentsReceived),
    }))
    .sort((a, b) => b.amount - a.amount);

  const collectionHistory: PaymentHistoryRow[] = periodPayments
    .map((payment) => {
      const order = orderById.get(payment.orderId);
      const customer = order ? customerById.get(order.customerId) : undefined;
      return {
        id: payment.id,
        receiptNumber: payment.receiptNumber || "—",
        customerName: payment.customerName || customer?.fullName || "Unknown Customer",
        orderNumber: payment.orderNumber || order?.orderNumber || "—",
        amount: round2(payment.amount),
        method: payment.method,
        paymentType: payment.paymentType,
        paidAt: payment.paidAt,
        transactionReference: payment.transactionReference,
      };
    })
    .sort((a, b) => (a.paidAt > b.paidAt ? -1 : 1));

  const paymentReport: PaymentReport = {
    totalPaymentsReceived,
    pendingPayments: outstandingPayments,
    fullyPaidOrders,
    partiallyPaidOrders,
    unpaidOrders,
    averagePayment: periodPayments.length ? round2(totalPaymentsReceived / periodPayments.length) : 0,
    collectionRate,
    paymentsByMethod,
    collectionHistory,
  };

  // ---------- Deliveries ----------
  const deliveryByOrder = new Map<string, ReportDeliveryInput>();
  for (const delivery of deliveries) {
    if (!delivery.orderId) continue;
    const existing = deliveryByOrder.get(delivery.orderId);
    if (!existing || (!existing.actualDelivery && delivery.actualDelivery)) {
      deliveryByOrder.set(delivery.orderId, delivery);
    }
  }

  const todayKey = dateToKey(now);
  const deliveryRows: DeliveryRow[] = [];

  for (const order of orders) {
    if (order.status === "cancelled") continue;

    const deliveryRecord = deliveryByOrder.get(order.id);
    const expectedDelivery = dateKey(order.expectedDelivery || deliveryRecord?.expectedDelivery);
    const actualDelivery = dateKey(order.actualDelivery || deliveryRecord?.actualDelivery);

    if (!isDateKeyInRange(expectedDelivery, range) && !isDateKeyInRange(actualDelivery, range)) {
      continue;
    }

    const customer = customerById.get(order.customerId);
    let status: ReportDeliveryStatus;
    let varianceDays: number | undefined;
    let daysUntilDue: number | undefined;

    if (actualDelivery) {
      varianceDays = expectedDelivery ? daysBetween(expectedDelivery, actualDelivery) : undefined;
      status = varianceDays !== undefined && varianceDays > 0 ? "delayed" : "on_time";
    } else if (expectedDelivery && expectedDelivery < todayKey) {
      status = "overdue";
      daysUntilDue = daysBetween(todayKey, expectedDelivery);
    } else {
      status = "upcoming";
      daysUntilDue = expectedDelivery ? daysBetween(todayKey, expectedDelivery) : undefined;
    }

    deliveryRows.push({
      id: order.id,
      orderNumber: order.orderNumber,
      customerName: customer?.fullName || "Unknown Customer",
      customerPhone: customer?.phone,
      expectedDelivery,
      actualDelivery: actualDelivery || undefined,
      status,
      varianceDays,
      daysUntilDue,
      garmentType: order.garmentType,
      totalAmount: round2(order.totalAmount),
    });
  }

  deliveryRows.sort((a, b) => {
    if (!a.expectedDelivery) return 1;
    if (!b.expectedDelivery) return -1;
    return a.expectedDelivery.localeCompare(b.expectedDelivery);
  });

  const scheduledRows = deliveryRows.filter((row) => isDateKeyInRange(row.expectedDelivery, range));
  const deliveredRows = deliveryRows.filter(
    (row) => row.actualDelivery && isDateKeyInRange(row.actualDelivery, range)
  );

  const onTimeDeliveries = scheduledRows.filter((row) => row.status === "on_time").length;
  const delayedDeliveries = scheduledRows.filter((row) => row.status === "delayed").length;
  const overdueDeliveries = scheduledRows.filter((row) => row.status === "overdue").length;
  const upcomingDeliveries = scheduledRows.filter((row) => row.status === "upcoming").length;
  const completedSchedules = onTimeDeliveries + delayedDeliveries;

  const delayValues = scheduledRows
    .filter((row) => row.status === "delayed" && typeof row.varianceDays === "number")
    .map((row) => row.varianceDays as number);

  const deliveryReport: DeliveryReport = {
    totalScheduledDeliveries: scheduledRows.length,
    deliveredOrders: deliveredRows.length,
    overdueDeliveries,
    upcomingDeliveries,
    onTimeDeliveries,
    delayedDeliveries,
    onTimePercentage: percent(onTimeDeliveries, completedSchedules),
    averageDelayDays: delayValues.length
      ? round2(delayValues.reduce((sum, value) => sum + value, 0) / delayValues.length)
      : 0,
    maxDelayDays: delayValues.length ? Math.max(...delayValues) : 0,
    performance: [
      { name: "On time", value: onTimeDeliveries, fill: "#22C55E" },
      { name: "Delayed", value: delayedDeliveries, fill: "#EF4444" },
      { name: "Overdue", value: overdueDeliveries, fill: "#F59E0B" },
      { name: "Upcoming", value: upcomingDeliveries, fill: "#3B82F6" },
    ],
    deliveryRows,
  };

  // ---------- Overview ----------
  const overview: OverviewReport = {
    totalRevenue,
    totalPaymentsReceived,
    outstandingPayments,
    totalOrders: periodOrders.length,
    completedOrders,
    activeOrders,
    cancelledOrders,
    totalCustomers: activeCustomers.length,
    newCustomers,
    upcomingDeliveries,
    overdueDeliveries,
    collectionRate,
    completionRate,
    averageOrderValue,
  };

  // ---------- Business summary ----------
  const rangeLabel = formatRangeLabel(range);
  const topGarments = ordersByGarment.slice(0, 3);
  const observations: string[] = [];

  observations.push(
    `${formatInr(totalRevenue)} in order value was booked from ${nonCancelledOrders} non-cancelled order${
      nonCancelledOrders === 1 ? "" : "s"
    } during ${rangeLabel}.`
  );
  observations.push(
    `${formatInr(totalPaymentsReceived)} in payments was collected in the same period, leaving ${formatInr(
      outstandingPayments
    )} outstanding against orders booked in the period.`
  );
  if (topGarments.length > 0) {
    observations.push(
      `The most ordered garment was ${topGarments[0].garmentType} with ${topGarments[0].count} order${
        topGarments[0].count === 1 ? "" : "s"
      } (${topGarments[0].share}% of non-cancelled orders).`
    );
  } else {
    observations.push("No non-cancelled garment orders were recorded in the selected period.");
  }
  observations.push(
    `${completedOrders} of ${nonCancelledOrders} non-cancelled orders were delivered, a completion rate of ${completionRate}%.`
  );
  if (scheduledRows.length > 0) {
    observations.push(
      `${onTimeDeliveries} deliveries were on time and ${delayedDeliveries} were delayed for schedules in the period; ${overdueDeliveries} are currently overdue and ${upcomingDeliveries} are upcoming.`
    );
  } else {
    observations.push("No deliveries were scheduled in the selected period.");
  }

  const summary: BusinessSummary = {
    revenueGenerated: totalRevenue,
    paymentsCollected: totalPaymentsReceived,
    outstandingBalance: outstandingPayments,
    collectionRate,
    mostPopularGarments: topGarments,
    orderCompletion: {
      total: periodOrders.length,
      completed: completedOrders,
      active: activeOrders,
      cancelled: cancelledOrders,
      rate: completionRate,
    },
    deliveryPerformance: {
      onTime: onTimeDeliveries,
      delayed: delayedDeliveries,
      overdue: overdueDeliveries,
      upcoming: upcomingDeliveries,
      onTimeRate: deliveryReport.onTimePercentage,
      averageDelayDays: deliveryReport.averageDelayDays,
    },
    observations,
  };

  return {
    range,
    rangeLabel,
    generatedAt: now.toISOString(),
    overview,
    sales,
    orders: orderReport,
    customers: customerReport,
    payments: paymentReport,
    deliveries: deliveryReport,
    summary,
  };
}
