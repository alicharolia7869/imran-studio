"use strict";
/**
 * Phase 11 integration check.
 *
 * Validates that the shared demo dataset is internally consistent and that the
 * derived helpers used by every module keep payments, deliveries and order
 * status independent.
 */
Object.defineProperty(exports, "__esModule", { value: true });
const demoData_1 = require("../src/data/demoData");
const data_store_1 = require("../src/lib/data-store");
let failures = 0;
const failuresList = [];
function check(label, actual, expected) {
    const ok = JSON.stringify(actual) === JSON.stringify(expected);
    if (!ok) {
        failures += 1;
        failuresList.push(`${label} (got ${JSON.stringify(actual)}, expected ${JSON.stringify(expected)})`);
    }
    console.log(`${ok ? "PASS" : "FAIL"}  ${label}: ${JSON.stringify(actual)}${ok ? "" : ` (expected ${JSON.stringify(expected)})`}`);
}
function checkTrue(label, condition, detail = "") {
    if (!condition) {
        failures += 1;
        failuresList.push(`${label}${detail ? ` - ${detail}` : ""}`);
    }
    console.log(`${condition ? "PASS" : "FAIL"}  ${label}${!condition && detail ? ` - ${detail}` : ""}`);
}
// ---------- Dataset shape ----------
check("demo customers", demoData_1.demoCustomers.length, 20);
check("demo orders", demoData_1.demoOrders.length, 30);
checkTrue("demo measurements seeded", demoData_1.demoMeasurements.length >= 20, `${demoData_1.demoMeasurements.length}`);
checkTrue("demo payments seeded", demoData_1.demoPayments.length >= 30, `${demoData_1.demoPayments.length}`);
checkTrue("demo deliveries seeded", demoData_1.demoDeliveries.length >= 20, `${demoData_1.demoDeliveries.length}`);
check("demo meta counts match", demoData_1.demoMeta.counts, {
    customers: demoData_1.demoCustomers.length,
    measurements: demoData_1.demoMeasurements.length,
    orders: demoData_1.demoOrders.length,
    payments: demoData_1.demoPayments.length,
    deliveries: demoData_1.demoDeliveries.length,
});
// ---------- Unique ids ----------
function duplicates(items) {
    const seen = new Set();
    const duplicated = [];
    for (const item of items) {
        if (seen.has(item.id))
            duplicated.push(item.id);
        seen.add(item.id);
    }
    return duplicated;
}
check("unique customer ids", duplicates(demoData_1.demoCustomers), []);
check("unique measurement ids", duplicates(demoData_1.demoMeasurements), []);
check("unique order ids", duplicates(demoData_1.demoOrders), []);
check("unique payment ids", duplicates(demoData_1.demoPayments), []);
check("unique delivery ids", duplicates(demoData_1.demoDeliveries), []);
check("unique order numbers", duplicates(demoData_1.demoOrders.map((order) => ({ id: order.orderNumber }))), []);
check("unique receipt numbers", duplicates(demoData_1.demoPayments.map((payment) => ({ id: payment.receiptNumber }))), []);
// ---------- Referential integrity ----------
const customerIds = new Set(demoData_1.demoCustomers.map((customer) => customer.id));
const measurementById = new Map(demoData_1.demoMeasurements.map((measurement) => [measurement.id, measurement]));
const orderById = new Map(demoData_1.demoOrders.map((order) => [order.id, order]));
checkTrue("every order references an existing customer", demoData_1.demoOrders.every((order) => customerIds.has(order.customerId)));
checkTrue("every measurement references an existing customer", demoData_1.demoMeasurements.every((measurement) => customerIds.has(measurement.customerId)));
checkTrue("every payment references an existing order", demoData_1.demoPayments.every((payment) => orderById.has(payment.orderId)));
checkTrue("every delivery references an existing order", demoData_1.demoDeliveries.every((delivery) => orderById.has(delivery.orderId)));
checkTrue("order measurement references exist and belong to the same customer", demoData_1.demoOrders.every((order) => {
    if (!order.measurementId)
        return true;
    const measurement = measurementById.get(order.measurementId);
    return Boolean(measurement) && measurement.customerId === order.customerId;
}));
checkTrue("payment order numbers match their order", demoData_1.demoPayments.every((payment) => orderById.get(payment.orderId)?.orderNumber === payment.orderNumber));
checkTrue("delivery order numbers and customer names match their order", demoData_1.demoDeliveries.every((delivery) => {
    const order = orderById.get(delivery.orderId);
    const customer = demoData_1.demoCustomers.find((item) => item.id === order?.customerId);
    return order?.orderNumber === delivery.orderNumber && customer?.fullName === delivery.customerName;
}));
// ---------- Payment derivation ----------
const derivedOrders = (0, data_store_1.withDerivedPayments)(demoData_1.demoOrders, demoData_1.demoPayments);
const derivedById = new Map(derivedOrders.map((order) => [order.id, order]));
checkTrue("order paid totals equal non-refunded payment sums", demoData_1.demoOrders.every((order) => {
    const derived = derivedById.get(order.id);
    const expected = demoData_1.demoPayments
        .filter((payment) => payment.orderId === order.id && !payment.isRefunded)
        .reduce((sum, payment) => sum + payment.amount, 0);
    return derived.totalPaid === expected;
}));
checkTrue("non-cancelled orders never overpay", demoData_1.demoOrders.every((order) => {
    const derived = derivedById.get(order.id);
    return derived.totalPaid <= order.totalAmount + 0.01;
}));
checkTrue("cancelled orders carry no collectable balance", demoData_1.demoOrders
    .filter((order) => order.status === "cancelled")
    .every((order) => {
    const derived = (0, data_store_1.deriveOrderPayments)(order, demoData_1.demoPayments);
    return derived.outstanding === 0;
}));
checkTrue("refunded payments never count towards paid totals", demoData_1.demoPayments
    .filter((payment) => payment.isRefunded)
    .every((payment) => {
    const derived = (0, data_store_1.deriveOrderPayments)(orderById.get(payment.orderId), demoData_1.demoPayments);
    const nonRefunded = demoData_1.demoPayments
        .filter((item) => item.orderId === payment.orderId && !item.isRefunded)
        .reduce((sum, item) => sum + item.amount, 0);
    return derived.totalPaid === nonRefunded;
}));
// ---------- Coverage of statuses and payment plans ----------
const orderStatuses = new Set(demoData_1.demoOrders.map((order) => order.status));
for (const status of ["draft", "confirmed", "in_progress", "ready", "delivered", "cancelled"]) {
    checkTrue(`order status present: ${status}`, orderStatuses.has(status));
}
const paymentStatuses = new Set(derivedOrders.map((order) => order.paymentStatus));
for (const status of ["paid", "partial", "unpaid"]) {
    checkTrue(`payment status present: ${status}`, paymentStatuses.has(status));
}
const paymentTypes = new Set(demoData_1.demoPayments.map((payment) => payment.paymentType));
for (const type of ["advance", "partial", "final", "refund"]) {
    checkTrue(`payment type present: ${type}`, paymentTypes.has(type));
}
// ---------- Delivery consistency ----------
const deliveryByOrder = new Map(demoData_1.demoDeliveries.map((delivery) => [delivery.orderId, delivery]));
checkTrue("delivered orders have a delivered delivery record and actual date", demoData_1.demoOrders
    .filter((order) => order.status === "delivered")
    .every((order) => {
    const delivery = deliveryByOrder.get(order.id);
    return Boolean(order.actualDelivery) && delivery?.status === "delivered" && Boolean(delivery?.actualDelivery);
}));
checkTrue("non-delivered orders are not marked delivered in delivery records", demoData_1.demoOrders
    .filter((order) => order.status !== "delivered" && order.status !== "cancelled")
    .every((order) => deliveryByOrder.get(order.id)?.status !== "delivered"));
checkTrue("cancelled orders have no active delivery schedule", demoData_1.demoOrders
    .filter((order) => order.status === "cancelled")
    .every((order) => !deliveryByOrder.has(order.id)));
// ---------- Demo variety for presentation ----------
const todayKey = (0, data_store_1.toDateKey)(new Date());
const activeOrders = demoData_1.demoOrders.filter((order) => order.status !== "delivered" && order.status !== "cancelled");
checkTrue("upcoming deliveries exist", activeOrders.some((order) => (0, data_store_1.toDateKey)(order.expectedDelivery) >= todayKey));
checkTrue("overdue deliveries exist", activeOrders.some((order) => (0, data_store_1.toDateKey)(order.expectedDelivery) < todayKey));
checkTrue("ready-for-delivery orders exist", demoData_1.demoOrders.some((order) => order.status === "ready"));
checkTrue("fully paid and partially paid orders both exist", demoData_1.demoOrders.some((order) => {
    const derived = derivedById.get(order.id);
    return derived.paymentStatus === "paid";
}) &&
    demoData_1.demoOrders.some((order) => {
        const derived = derivedById.get(order.id);
        return derived.paymentStatus === "partial";
    }));
checkTrue("fully unpaid orders exist", demoData_1.demoOrders.some((order) => derivedById.get(order.id).paymentStatus === "unpaid"));
// ---------- Status independence (pure simulation) ----------
const overduePaidOrder = demoData_1.demoOrders.find((order) => {
    const derived = derivedById.get(order.id);
    return (order.status !== "delivered" &&
        order.status !== "cancelled" &&
        (0, data_store_1.toDateKey)(order.expectedDelivery) < todayKey &&
        derived.paymentStatus === "paid");
});
checkTrue("a fully paid order can still be undelivered and overdue", Boolean(overduePaidOrder));
const deliveredUnpaidShape = {
    ...demoData_1.demoOrders[0],
    id: "ord_sim_delivered_unpaid",
    status: "delivered",
    totalAmount: 5000,
    actualDelivery: new Date().toISOString(),
};
const deliveredUnpaidDerived = (0, data_store_1.deriveOrderPayments)(deliveredUnpaidShape, []);
check("delivery alone does not mark an order paid", deliveredUnpaidDerived.paymentStatus, "unpaid");
check("delivered order can still have an outstanding balance", deliveredUnpaidDerived.outstanding, 5000);
const partialPayment = {
    id: "pay_sim_partial",
    orderId: deliveredUnpaidShape.id,
    orderNumber: deliveredUnpaidShape.orderNumber,
    customerName: "Simulation",
    amount: 2000,
    method: "cash",
    paymentType: "partial",
    paidAt: new Date().toISOString(),
    receiptNumber: "RCP-SIM-1",
};
check("a partial payment marks the order partially paid", (0, data_store_1.deriveOrderPayments)(deliveredUnpaidShape, [partialPayment]).paymentStatus, "partial");
check("the outstanding balance reduces by the payment amount", (0, data_store_1.deriveOrderPayments)(deliveredUnpaidShape, [partialPayment]).outstanding, 3000);
const finalPayment = { ...partialPayment, id: "pay_sim_final", amount: 3000, paymentType: "final" };
check("advance plus final payment fully settles the order", (0, data_store_1.deriveOrderPayments)(deliveredUnpaidShape, [partialPayment, finalPayment]).paymentStatus, "paid");
check("refunding the final payment reopens the balance", (0, data_store_1.deriveOrderPayments)(deliveredUnpaidShape, [
    partialPayment,
    { ...finalPayment, isRefunded: true },
]).outstanding, 3000);
const cancelledShape = { ...deliveredUnpaidShape, status: "cancelled" };
const cancelledDerived = (0, data_store_1.deriveOrderPayments)(cancelledShape, [partialPayment]);
check("cancelled orders never expose an outstanding balance", cancelledDerived.outstanding, 0);
check("cancelled orders keep payment history visible", cancelledDerived.totalPaid, 2000);
// ---------- Summary ----------
console.log("");
console.log(`Customers: ${demoData_1.demoCustomers.length}`);
console.log(`Orders: ${demoData_1.demoOrders.length} (${demoData_1.demoOrders.filter((o) => o.status === "delivered").length} delivered)`);
console.log(`Measurements: ${demoData_1.demoMeasurements.length}`);
console.log(`Payments: ${demoData_1.demoPayments.length}`);
console.log(`Deliveries: ${demoData_1.demoDeliveries.length}`);
console.log(`Order value: ₹${demoData_1.demoOrders.reduce((sum, order) => sum + order.totalAmount, 0).toLocaleString("en-IN")}`);
if (failures === 0) {
    console.log("\nAll Phase 11 integration checks passed.");
    process.exit(0);
}
else {
    console.log(`\n${failures} check(s) failed:`);
    for (const failure of failuresList)
        console.log(`  - ${failure}`);
    process.exit(1);
}
