"use strict";
/**
 * Phase 11 workflow check.
 *
 * Runs the real service layer against an in-memory localStorage shim:
 * customer -> measurement -> order -> advance payment -> production status ->
 * delivery schedule/reschedule -> confirmed delivery -> final payment -> reset.
 */
Object.defineProperty(exports, "__esModule", { value: true });
const customer_service_1 = require("../src/services/customer.service");
const measurement_service_1 = require("../src/services/measurement.service");
const order_service_1 = require("../src/services/order.service");
const payment_service_1 = require("../src/services/payment.service");
const delivery_service_1 = require("../src/services/delivery.service");
const notification_service_1 = require("../src/services/notification.service");
const demo_service_1 = require("../src/services/demo.service");
class MemoryStorage {
    constructor() {
        this.store = new Map();
    }
    get length() {
        return this.store.size;
    }
    getItem(key) {
        return this.store.has(key) ? this.store.get(key) : null;
    }
    setItem(key, value) {
        this.store.set(key, String(value));
    }
    removeItem(key) {
        this.store.delete(key);
    }
    clear() {
        this.store.clear();
    }
    key(index) {
        return Array.from(this.store.keys())[index] ?? null;
    }
}
const storage = new MemoryStorage();
globalThis.window = {
    localStorage: storage,
};
globalThis.localStorage = storage;
let failures = 0;
function check(label, actual, expected) {
    const ok = JSON.stringify(actual) === JSON.stringify(expected);
    if (!ok)
        failures += 1;
    console.log(`${ok ? "PASS" : "FAIL"}  ${label}: ${JSON.stringify(actual)}${ok ? "" : ` (expected ${JSON.stringify(expected)})`}`);
}
function checkTrue(label, condition, detail = "") {
    if (!condition)
        failures += 1;
    console.log(`${condition ? "PASS" : "FAIL"}  ${label}${!condition && detail ? ` - ${detail}` : ""}`);
}
async function expectFailure(label, action) {
    try {
        await action();
        failures += 1;
        console.log(`FAIL  ${label}: expected an error but the action succeeded`);
    }
    catch {
        console.log(`PASS  ${label}`);
    }
}
function dateKeyInDays(days) {
    const now = new Date();
    const target = new Date(now.getFullYear(), now.getMonth(), now.getDate() + days);
    return `${target.getFullYear()}-${String(target.getMonth() + 1).padStart(2, "0")}-${String(target.getDate()).padStart(2, "0")}`;
}
async function main() {
    // Start from the pristine demo dataset.
    await demo_service_1.demoService.resetDemoData();
    const initialCustomers = await customer_service_1.customerService.list();
    const initialOrders = await order_service_1.orderService.list();
    check("reset restores 20 customers", initialCustomers.length, 20);
    check("reset restores 30 orders", initialOrders.length, 30);
    // 1. Create a customer.
    const customer = await customer_service_1.customerService.create({
        fullName: "Workflow Test Customer",
        phone: "+91 90000 00001",
        email: "workflow@example.com",
        address: "1 Test Lane",
        city: "Mumbai",
        postalCode: "400001",
        notes: "Created by the Phase 11 workflow check",
    });
    check("customer created", customer.fullName, "Workflow Test Customer");
    checkTrue("customer id generated", customer.id.startsWith("cust_"));
    // 2. Add measurements for that customer.
    const measurement = await measurement_service_1.measurementService.create({
        customerId: customer.id,
        garmentType: "Suit",
        unit: "cm",
        chest: 100,
        shoulder: 46,
        sleeveLength: 65,
        shirtLength: 78,
        neck: 40,
        waist: 84,
        notes: "Workflow measurement",
    });
    check("measurement linked to customer", measurement.customerId, customer.id);
    check("measurement uses current customer name", measurement.customerName, "Workflow Test Customer");
    const customerMeasurements = await measurement_service_1.measurementService.listByCustomer(customer.id);
    check("measurement appears in customer history", customerMeasurements.length, 1);
    // 3. Create an order that references the measurement.
    const order = await order_service_1.orderService.create({
        customerId: customer.id,
        garmentType: "Workflow Suit",
        measurementId: measurement.id,
        status: "confirmed",
        expectedDelivery: dateKeyInDays(5),
        totalAmount: 10000,
        depositAmount: 0,
        notes: "Workflow order",
    });
    check("order created for customer", order.customerId, customer.id);
    check("order keeps measurement reference", order.measurementId, measurement.id);
    check("new order starts unpaid", order.paymentStatus, "unpaid");
    check("new order has full outstanding balance", order.outstanding, 10000);
    // 4. Record an advance payment.
    const advance = await payment_service_1.paymentService.create({
        orderId: order.id,
        amount: 4000,
        method: "upi",
        paymentType: "advance",
        paidAt: new Date().toISOString(),
        notes: "Workflow advance",
    });
    check("advance payment linked to order", advance.orderId, order.id);
    let current = await order_service_1.orderService.get(order.id);
    check("advance sets partial payment status", current?.paymentStatus, "partial");
    check("advance reduces outstanding", current?.outstanding, 6000);
    let summary = await payment_service_1.paymentService.getSummary(order.id);
    check("payment summary total paid", summary?.totalPaid, 4000);
    check("payment summary outstanding", summary?.outstanding, 6000);
    await expectFailure("overpayment is rejected", () => payment_service_1.paymentService.create({
        orderId: order.id,
        amount: 99999,
        method: "cash",
        paymentType: "final",
        paidAt: new Date().toISOString(),
    }));
    // 5. Advance the production status.
    await order_service_1.orderService.updateStatus(order.id, "in_progress");
    await order_service_1.orderService.updateStatus(order.id, "ready");
    current = await order_service_1.orderService.get(order.id);
    check("order reaches ready status", current?.status, "ready");
    check("status changes do not alter payment status", current?.paymentStatus, "partial");
    // 6. Schedule and reschedule the delivery.
    const delivery = await delivery_service_1.deliveryService.schedule({
        orderId: order.id,
        expectedDelivery: dateKeyInDays(5),
        notes: "Workflow delivery",
    });
    check("delivery record created", delivery.orderId, order.id);
    check("delivery starts pending", delivery.status, "pending");
    const newDate = dateKeyInDays(7);
    await delivery_service_1.deliveryService.reschedule(delivery.id, newDate);
    current = await order_service_1.orderService.get(order.id);
    check("reschedule updates the order expected date", current?.expectedDelivery.slice(0, 10), newDate);
    // 7. Confirm delivery - order becomes delivered, payment stays partial.
    await delivery_service_1.deliveryService.markDelivered(delivery.id);
    current = await order_service_1.orderService.get(order.id);
    check("confirmed delivery marks the order delivered", current?.status, "delivered");
    checkTrue("confirmed delivery records an actual date", Boolean(current?.actualDelivery));
    check("delivery does not change payment status", current?.paymentStatus, "partial");
    check("delivery does not settle the balance", current?.outstanding, 6000);
    const linkedDelivery = await delivery_service_1.deliveryService.get(delivery.id);
    check("delivery record marked delivered", linkedDelivery?.status, "delivered");
    // 8. Record the final payment.
    await payment_service_1.paymentService.create({
        orderId: order.id,
        amount: 6000,
        method: "cash",
        paymentType: "final",
        paidAt: new Date().toISOString(),
        notes: "Workflow final payment",
    });
    current = await order_service_1.orderService.get(order.id);
    check("final payment settles the order", current?.paymentStatus, "paid");
    check("settled order has zero outstanding", current?.outstanding, 0);
    const history = await payment_service_1.paymentService.listByOrder(order.id);
    check("payment history keeps both payments", history.length, 2);
    // 9. Editing the customer keeps linked records consistent.
    await customer_service_1.customerService.update(customer.id, { fullName: "Workflow Test Customer Updated" });
    const updatedOrder = await order_service_1.orderService.get(order.id);
    const updatedCustomer = await customer_service_1.customerService.get(customer.id);
    check("edited customer keeps order link", updatedOrder?.customerId, customer.id);
    check("edited customer name persisted", updatedCustomer?.fullName, "Workflow Test Customer Updated");
    // 10. Cancelled orders never accept payments or expose a balance.
    const cancelTarget = await order_service_1.orderService.create({
        customerId: customer.id,
        garmentType: "Cancel Test",
        status: "confirmed",
        expectedDelivery: dateKeyInDays(3),
        totalAmount: 5000,
        depositAmount: 0,
    });
    await order_service_1.orderService.updateStatus(cancelTarget.id, "cancelled");
    const cancelled = await order_service_1.orderService.get(cancelTarget.id);
    check("cancelled order keeps cancelled status", cancelled?.status, "cancelled");
    check("cancelled order exposes no outstanding balance", cancelled?.outstanding, 0);
    await expectFailure("cancelled orders reject new payments", () => payment_service_1.paymentService.create({
        orderId: cancelTarget.id,
        amount: 1000,
        method: "cash",
        paymentType: "partial",
        paidAt: new Date().toISOString(),
    }));
    await expectFailure("cancelled orders cannot be scheduled for delivery", () => delivery_service_1.deliveryService.schedule({
        orderId: cancelTarget.id,
        expectedDelivery: dateKeyInDays(5),
    }));
    // 11. Refunds keep history and reopen the balance.
    const refundTarget = await payment_service_1.paymentService.refund(advance.id);
    check("refund operation succeeds", refundTarget, true);
    current = await order_service_1.orderService.get(order.id);
    check("refund reopens the outstanding balance", current?.outstanding, 4000);
    check("refund changes payment status", current?.paymentStatus, "partial");
    const refundHistory = await payment_service_1.paymentService.listByOrder(order.id);
    check("refunded payment stays in history", refundHistory.length, 2);
    check("refunded payment flagged", refundHistory.find((item) => item.id === advance.id)?.isRefunded, true);
    // 12. Dashboard/report services see the same records.
    const stats = await payment_service_1.paymentService.getStats();
    checkTrue("payment stats expose collected totals", stats.totalReceived > 0);
    const notifications = await notification_service_1.notificationService.list();
    checkTrue("workflow actions generated notifications", notifications.length > 0);
    // 13. Reset removes workflow records and restores demo data.
    await demo_service_1.demoService.resetDemoData();
    const finalCustomers = await customer_service_1.customerService.list();
    const finalOrders = await order_service_1.orderService.list();
    check("reset restores original customer count", finalCustomers.length, 20);
    check("reset restores original order count", finalOrders.length, 30);
    check("reset removes the workflow customer", finalCustomers.some((item) => item.id === customer.id), false);
    check("reset removes the workflow order", finalOrders.some((item) => item.id === order.id), false);
    console.log(failures === 0 ? "\nAll workflow checks passed." : `\n${failures} workflow check(s) failed.`);
    process.exit(failures === 0 ? 0 : 1);
}
main().catch((error) => {
    console.error("Workflow check crashed:", error);
    process.exit(1);
});
