/**
 * Phase 11 integration check.
 *
 * Validates that the shared demo dataset is internally consistent and that the
 * derived helpers used by every module keep payments, deliveries and order
 * status independent.
 */

import {
  demoCustomers,
  demoMeasurements,
  demoOrders,
  demoPayments,
  demoDeliveries,
  demoMeta,
} from "../src/data/demoData";
import { deriveOrderPayments, withDerivedPayments, toDateKey } from "../src/lib/data-store";

let failures = 0;
const failuresList: string[] = [];

function check(label: string, actual: unknown, expected: unknown) {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  if (!ok) {
    failures += 1;
    failuresList.push(`${label} (got ${JSON.stringify(actual)}, expected ${JSON.stringify(expected)})`);
  }
  console.log(
    `${ok ? "PASS" : "FAIL"}  ${label}: ${JSON.stringify(actual)}${
      ok ? "" : ` (expected ${JSON.stringify(expected)})`
    }`
  );
}

function checkTrue(label: string, condition: boolean, detail = "") {
  if (!condition) {
    failures += 1;
    failuresList.push(`${label}${detail ? ` - ${detail}` : ""}`);
  }
  console.log(`${condition ? "PASS" : "FAIL"}  ${label}${!condition && detail ? ` - ${detail}` : ""}`);
}

// ---------- Dataset shape ----------
check("demo customers", demoCustomers.length, 20);
check("demo orders", demoOrders.length, 30);
checkTrue("demo measurements seeded", demoMeasurements.length >= 20, `${demoMeasurements.length}`);
checkTrue("demo payments seeded", demoPayments.length >= 30, `${demoPayments.length}`);
checkTrue("demo deliveries seeded", demoDeliveries.length >= 20, `${demoDeliveries.length}`);
check("demo meta counts match", demoMeta.counts, {
  customers: demoCustomers.length,
  measurements: demoMeasurements.length,
  orders: demoOrders.length,
  payments: demoPayments.length,
  deliveries: demoDeliveries.length,
});

// ---------- Unique ids ----------
function duplicates(items: Array<{ id: string }>): string[] {
  const seen = new Set<string>();
  const duplicated: string[] = [];
  for (const item of items) {
    if (seen.has(item.id)) duplicated.push(item.id);
    seen.add(item.id);
  }
  return duplicated;
}
check("unique customer ids", duplicates(demoCustomers), []);
check("unique measurement ids", duplicates(demoMeasurements), []);
check("unique order ids", duplicates(demoOrders), []);
check("unique payment ids", duplicates(demoPayments), []);
check("unique delivery ids", duplicates(demoDeliveries), []);
check("unique order numbers", duplicates(demoOrders.map((order) => ({ id: order.orderNumber }))), []);
check("unique receipt numbers", duplicates(demoPayments.map((payment) => ({ id: payment.receiptNumber }))), []);

// ---------- Referential integrity ----------
const customerIds = new Set(demoCustomers.map((customer) => customer.id));
const measurementById = new Map(demoMeasurements.map((measurement) => [measurement.id, measurement]));
const orderById = new Map(demoOrders.map((order) => [order.id, order]));

checkTrue(
  "every order references an existing customer",
  demoOrders.every((order) => customerIds.has(order.customerId))
);
checkTrue(
  "every measurement references an existing customer",
  demoMeasurements.every((measurement) => customerIds.has(measurement.customerId))
);
checkTrue(
  "every payment references an existing order",
  demoPayments.every((payment) => orderById.has(payment.orderId))
);
checkTrue(
  "every delivery references an existing order",
  demoDeliveries.every((delivery) => orderById.has(delivery.orderId))
);
checkTrue(
  "order measurement references exist and belong to the same customer",
  demoOrders.every((order) => {
    if (!order.measurementId) return true;
    const measurement = measurementById.get(order.measurementId);
    return Boolean(measurement) && measurement!.customerId === order.customerId;
  })
);
checkTrue(
  "payment order numbers match their order",
  demoPayments.every((payment) => orderById.get(payment.orderId)?.orderNumber === payment.orderNumber)
);
checkTrue(
  "delivery order numbers and customer names match their order",
  demoDeliveries.every((delivery) => {
    const order = orderById.get(delivery.orderId);
    const customer = demoCustomers.find((item) => item.id === order?.customerId);
    return order?.orderNumber === delivery.orderNumber && customer?.fullName === delivery.customerName;
  })
);

// ---------- Payment derivation ----------
const derivedOrders = withDerivedPayments(demoOrders, demoPayments);
const derivedById = new Map(derivedOrders.map((order) => [order.id, order]));

checkTrue(
  "order paid totals equal non-refunded payment sums",
  demoOrders.every((order) => {
    const derived = derivedById.get(order.id)!;
    const expected = demoPayments
      .filter((payment) => payment.orderId === order.id && !payment.isRefunded)
      .reduce((sum, payment) => sum + payment.amount, 0);
    return derived.totalPaid === expected;
  })
);
checkTrue(
  "non-cancelled orders never overpay",
  demoOrders.every((order) => {
    const derived = derivedById.get(order.id)!;
    return derived.totalPaid <= order.totalAmount + 0.01;
  })
);
checkTrue(
  "cancelled orders carry no collectable balance",
  demoOrders
    .filter((order) => order.status === "cancelled")
    .every((order) => {
      const derived = deriveOrderPayments(order, demoPayments);
      return derived.outstanding === 0;
    })
);
checkTrue(
  "refunded payments never count towards paid totals",
  demoPayments
    .filter((payment) => payment.isRefunded)
    .every((payment) => {
      const derived = deriveOrderPayments(orderById.get(payment.orderId)!, demoPayments);
      const nonRefunded = demoPayments
        .filter((item) => item.orderId === payment.orderId && !item.isRefunded)
        .reduce((sum, item) => sum + item.amount, 0);
      return derived.totalPaid === nonRefunded;
    })
);

// ---------- Coverage of statuses and payment plans ----------
const orderStatuses = new Set(demoOrders.map((order) => order.status));
for (const status of ["draft", "confirmed", "in_progress", "ready", "delivered", "cancelled"]) {
  checkTrue(`order status present: ${status}`, orderStatuses.has(status as typeof demoOrders[number]["status"]));
}
const paymentStatuses = new Set(derivedOrders.map((order) => order.paymentStatus));
for (const status of ["paid", "partial", "unpaid"]) {
  checkTrue(`payment status present: ${status}`, paymentStatuses.has(status as typeof derivedOrders[number]["paymentStatus"]));
}
const paymentTypes = new Set(demoPayments.map((payment) => payment.paymentType));
for (const type of ["advance", "partial", "final", "refund"]) {
  checkTrue(`payment type present: ${type}`, paymentTypes.has(type as typeof demoPayments[number]["paymentType"]));
}

// ---------- Delivery consistency ----------
const deliveryByOrder = new Map(demoDeliveries.map((delivery) => [delivery.orderId, delivery]));
checkTrue(
  "delivered orders have a delivered delivery record and actual date",
  demoOrders
    .filter((order) => order.status === "delivered")
    .every((order) => {
      const delivery = deliveryByOrder.get(order.id);
      return Boolean(order.actualDelivery) && delivery?.status === "delivered" && Boolean(delivery?.actualDelivery);
    })
);
checkTrue(
  "non-delivered orders are not marked delivered in delivery records",
  demoOrders
    .filter((order) => order.status !== "delivered" && order.status !== "cancelled")
    .every((order) => deliveryByOrder.get(order.id)?.status !== "delivered")
);
checkTrue(
  "cancelled orders have no active delivery schedule",
  demoOrders
    .filter((order) => order.status === "cancelled")
    .every((order) => !deliveryByOrder.has(order.id))
);

// ---------- Demo variety for presentation ----------
const todayKey = toDateKey(new Date());
const activeOrders = demoOrders.filter((order) => order.status !== "delivered" && order.status !== "cancelled");
checkTrue(
  "upcoming deliveries exist",
  activeOrders.some((order) => toDateKey(order.expectedDelivery) >= todayKey)
);
checkTrue(
  "overdue deliveries exist",
  activeOrders.some((order) => toDateKey(order.expectedDelivery) < todayKey)
);
checkTrue(
  "ready-for-delivery orders exist",
  demoOrders.some((order) => order.status === "ready")
);
checkTrue(
  "fully paid and partially paid orders both exist",
  demoOrders.some((order) => {
    const derived = derivedById.get(order.id)!;
    return derived.paymentStatus === "paid";
  }) &&
    demoOrders.some((order) => {
      const derived = derivedById.get(order.id)!;
      return derived.paymentStatus === "partial";
    })
);
checkTrue(
  "fully unpaid orders exist",
  demoOrders.some((order) => derivedById.get(order.id)!.paymentStatus === "unpaid")
);

// ---------- Status independence (pure simulation) ----------
const overduePaidOrder = demoOrders.find((order) => {
  const derived = derivedById.get(order.id)!;
  return (
    order.status !== "delivered" &&
    order.status !== "cancelled" &&
    toDateKey(order.expectedDelivery) < todayKey &&
    derived.paymentStatus === "paid"
  );
});
checkTrue("a fully paid order can still be undelivered and overdue", Boolean(overduePaidOrder));

const deliveredUnpaidShape = {
  ...demoOrders[0],
  id: "ord_sim_delivered_unpaid",
  status: "delivered" as const,
  totalAmount: 5000,
  actualDelivery: new Date().toISOString(),
};
const deliveredUnpaidDerived = deriveOrderPayments(deliveredUnpaidShape, []);
check("delivery alone does not mark an order paid", deliveredUnpaidDerived.paymentStatus, "unpaid");
check("delivered order can still have an outstanding balance", deliveredUnpaidDerived.outstanding, 5000);

const partialPayment = {
  id: "pay_sim_partial",
  orderId: deliveredUnpaidShape.id,
  orderNumber: deliveredUnpaidShape.orderNumber,
  customerName: "Simulation",
  amount: 2000,
  method: "cash" as const,
  paymentType: "partial" as const,
  paidAt: new Date().toISOString(),
  receiptNumber: "RCP-SIM-1",
};
check(
  "a partial payment marks the order partially paid",
  deriveOrderPayments(deliveredUnpaidShape, [partialPayment]).paymentStatus,
  "partial"
);
check(
  "the outstanding balance reduces by the payment amount",
  deriveOrderPayments(deliveredUnpaidShape, [partialPayment]).outstanding,
  3000
);

const finalPayment = { ...partialPayment, id: "pay_sim_final", amount: 3000, paymentType: "final" as const };
check(
  "advance plus final payment fully settles the order",
  deriveOrderPayments(deliveredUnpaidShape, [partialPayment, finalPayment]).paymentStatus,
  "paid"
);
check(
  "refunding the final payment reopens the balance",
  deriveOrderPayments(deliveredUnpaidShape, [
    partialPayment,
    { ...finalPayment, isRefunded: true },
  ]).outstanding,
  3000
);

const cancelledShape = { ...deliveredUnpaidShape, status: "cancelled" as const };
const cancelledDerived = deriveOrderPayments(cancelledShape, [partialPayment]);
check("cancelled orders never expose an outstanding balance", cancelledDerived.outstanding, 0);
check("cancelled orders keep payment history visible", cancelledDerived.totalPaid, 2000);

// ---------- Summary ----------
console.log("");
console.log(`Customers: ${demoCustomers.length}`);
console.log(`Orders: ${demoOrders.length} (${demoOrders.filter((o) => o.status === "delivered").length} delivered)`);
console.log(`Measurements: ${demoMeasurements.length}`);
console.log(`Payments: ${demoPayments.length}`);
console.log(`Deliveries: ${demoDeliveries.length}`);
console.log(`Order value: ₹${demoOrders.reduce((sum, order) => sum + order.totalAmount, 0).toLocaleString("en-IN")}`);

if (failures === 0) {
  console.log("\nAll Phase 11 integration checks passed.");
  process.exit(0);
} else {
  console.log(`\n${failures} check(s) failed:`);
  for (const failure of failuresList) console.log(`  - ${failure}`);
  process.exit(1);
}
