"use strict";
/**
 * Demo Service - installs and restores the shared demo dataset.
 *
 * The demo dataset is the single source of truth for customers, measurements,
 * orders, payments and deliveries. Resetting writes those seed records back to
 * storage and clears generated notifications, so the demo returns to its
 * original, internally consistent state.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.demoService = void 0;
exports.ensureDemoData = ensureDemoData;
const demoData_1 = require("@/data/demoData");
const data_store_1 = require("@/lib/data-store");
function seedRecords() {
    (0, data_store_1.writeList)(data_store_1.STORAGE_KEYS.customers, demoData_1.demoCustomers);
    (0, data_store_1.writeList)(data_store_1.STORAGE_KEYS.measurements, demoData_1.demoMeasurements);
    (0, data_store_1.writeList)(data_store_1.STORAGE_KEYS.orders, demoData_1.demoOrders);
    (0, data_store_1.writeList)(data_store_1.STORAGE_KEYS.payments, demoData_1.demoPayments);
    (0, data_store_1.writeList)(data_store_1.STORAGE_KEYS.deliveries, demoData_1.demoDeliveries);
    (0, data_store_1.writeList)(data_store_1.STORAGE_KEYS.demoMeta, [demoData_1.demoMeta]);
}
/** Install the demo dataset on first run (does not overwrite existing edits). */
function ensureDemoData() {
    if (!(0, data_store_1.isBrowser)())
        return;
    const customers = (0, data_store_1.readList)(data_store_1.STORAGE_KEYS.customers, []);
    if (customers.length === 0) {
        seedRecords();
        return;
    }
    // Fill in any dataset that has never been written, so all modules agree.
    const pairs = [
        [data_store_1.STORAGE_KEYS.measurements, demoData_1.demoMeasurements],
        [data_store_1.STORAGE_KEYS.orders, demoData_1.demoOrders],
        [data_store_1.STORAGE_KEYS.payments, demoData_1.demoPayments],
        [data_store_1.STORAGE_KEYS.deliveries, demoData_1.demoDeliveries],
        [data_store_1.STORAGE_KEYS.demoMeta, [demoData_1.demoMeta]],
    ];
    for (const [key, seed] of pairs) {
        const stored = (0, data_store_1.readList)(key, []);
        if (stored.length === 0)
            (0, data_store_1.writeList)(key, seed);
    }
}
exports.demoService = {
    /** Restore the original demo dataset. User edits are discarded by design. */
    async resetDemoData() {
        await new Promise((resolve) => setTimeout(resolve, 350));
        if (!(0, data_store_1.isBrowser)()) {
            throw new Error("Demo data can only be reset in the browser");
        }
        seedRecords();
        (0, data_store_1.writeList)(data_store_1.STORAGE_KEYS.notifications, []);
        window.localStorage.removeItem(data_store_1.STORAGE_KEYS.notificationLastCheck);
        return this.getStatus();
    },
    async getStatus() {
        await new Promise((resolve) => setTimeout(resolve, 100));
        if (!(0, data_store_1.isBrowser)()) {
            return {
                isDemo: true,
                generatedAt: demoData_1.demoMeta.generatedAt,
                counts: {
                    customers: demoData_1.demoCustomers.length,
                    measurements: demoData_1.demoMeasurements.length,
                    orders: demoData_1.demoOrders.length,
                    payments: demoData_1.demoPayments.length,
                    deliveries: demoData_1.demoDeliveries.length,
                    notifications: 0,
                },
            };
        }
        const counts = {
            customers: (0, data_store_1.uniqueById)((0, data_store_1.readList)(data_store_1.STORAGE_KEYS.customers, demoData_1.demoCustomers)).length,
            measurements: (0, data_store_1.uniqueById)((0, data_store_1.readList)(data_store_1.STORAGE_KEYS.measurements, demoData_1.demoMeasurements)).length,
            orders: (0, data_store_1.uniqueById)((0, data_store_1.readList)(data_store_1.STORAGE_KEYS.orders, demoData_1.demoOrders)).length,
            payments: (0, data_store_1.uniqueById)((0, data_store_1.readList)(data_store_1.STORAGE_KEYS.payments, demoData_1.demoPayments)).length,
            deliveries: (0, data_store_1.uniqueById)((0, data_store_1.readList)(data_store_1.STORAGE_KEYS.deliveries, demoData_1.demoDeliveries)).length,
            notifications: (0, data_store_1.uniqueById)((0, data_store_1.readList)(data_store_1.STORAGE_KEYS.notifications, [])).length,
        };
        return {
            isDemo: true,
            generatedAt: demoData_1.demoMeta.generatedAt,
            counts,
        };
    },
    /** Check whether the currently stored data is the original demo dataset. */
    async isDemoData() {
        if (!(0, data_store_1.isBrowser)())
            return true;
        try {
            const storedMeta = (0, data_store_1.readList)(data_store_1.STORAGE_KEYS.demoMeta, []);
            if (storedMeta.length === 0)
                return false;
            const meta = storedMeta[0];
            return meta.tag === demoData_1.demoMeta.tag && meta.version === demoData_1.demoMeta.version;
        }
        catch {
            return false;
        }
    },
};
