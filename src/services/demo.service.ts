/**
 * Demo Service - installs and restores the shared demo dataset.
 *
 * The demo dataset is the single source of truth for customers, measurements,
 * orders, payments and deliveries. Resetting writes those seed records back to
 * storage and clears generated notifications, so the demo returns to its
 * original, internally consistent state.
 */

import {
  demoCustomers,
  demoMeasurements,
  demoOrders,
  demoPayments,
  demoDeliveries,
  demoMeta,
} from "@/data/demoData";
import {
  STORAGE_KEYS,
  isBrowser,
  readList,
  writeList,
  uniqueById,
} from "@/lib/data-store";

export interface DemoCounts {
  customers: number;
  measurements: number;
  orders: number;
  payments: number;
  deliveries: number;
  notifications: number;
}

export interface DemoStatus {
  isDemo: boolean;
  generatedAt: string | null;
  counts: DemoCounts;
}

function seedRecords(): void {
  writeList(STORAGE_KEYS.customers, demoCustomers);
  writeList(STORAGE_KEYS.measurements, demoMeasurements);
  writeList(STORAGE_KEYS.orders, demoOrders);
  writeList(STORAGE_KEYS.payments, demoPayments);
  writeList(STORAGE_KEYS.deliveries, demoDeliveries);
  writeList(STORAGE_KEYS.demoMeta, [demoMeta]);
}

/** Install the demo dataset on first run (does not overwrite existing edits). */
export function ensureDemoData(): void {
  if (!isBrowser()) return;
  const customers = readList(STORAGE_KEYS.customers, []);
  if (customers.length === 0) {
    seedRecords();
    return;
  }
  // Fill in any dataset that has never been written, so all modules agree.
  const pairs: Array<[string, unknown[]]> = [
    [STORAGE_KEYS.measurements, demoMeasurements],
    [STORAGE_KEYS.orders, demoOrders],
    [STORAGE_KEYS.payments, demoPayments],
    [STORAGE_KEYS.deliveries, demoDeliveries],
    [STORAGE_KEYS.demoMeta, [demoMeta]],
  ];
  for (const [key, seed] of pairs) {
    const stored = readList<{ id?: string }>(key, []);
    if (stored.length === 0) writeList(key, seed);
  }
}

export const demoService = {
  /** Restore the original demo dataset. User edits are discarded by design. */
  async resetDemoData(): Promise<DemoStatus> {
    await new Promise((resolve) => setTimeout(resolve, 350));
    if (!isBrowser()) {
      throw new Error("Demo data can only be reset in the browser");
    }

    seedRecords();
    writeList(STORAGE_KEYS.notifications, []);
    window.localStorage.removeItem(STORAGE_KEYS.notificationLastCheck);

    return this.getStatus();
  },

  async getStatus(): Promise<DemoStatus> {
    await new Promise((resolve) => setTimeout(resolve, 100));
    if (!isBrowser()) {
      return {
        isDemo: true,
        generatedAt: demoMeta.generatedAt,
        counts: {
          customers: demoCustomers.length,
          measurements: demoMeasurements.length,
          orders: demoOrders.length,
          payments: demoPayments.length,
          deliveries: demoDeliveries.length,
          notifications: 0,
        },
      };
    }

    const counts: DemoCounts = {
      customers: uniqueById(readList(STORAGE_KEYS.customers, demoCustomers)).length,
      measurements: uniqueById(readList(STORAGE_KEYS.measurements, demoMeasurements)).length,
      orders: uniqueById(readList(STORAGE_KEYS.orders, demoOrders)).length,
      payments: uniqueById(readList(STORAGE_KEYS.payments, demoPayments)).length,
      deliveries: uniqueById(readList(STORAGE_KEYS.deliveries, demoDeliveries)).length,
      notifications: uniqueById(readList(STORAGE_KEYS.notifications, [])).length,
    };

    return {
      isDemo: true,
      generatedAt: demoMeta.generatedAt,
      counts,
    };
  },

  /** Check whether the currently stored data is the original demo dataset. */
  async isDemoData(): Promise<boolean> {
    if (!isBrowser()) return true;
    try {
      const storedMeta = readList(STORAGE_KEYS.demoMeta, []);
      if (storedMeta.length === 0) return false;
      const meta = storedMeta[0] as { tag?: string; version?: number };
      return meta.tag === demoMeta.tag && meta.version === demoMeta.version;
    } catch {
      return false;
    }
  },
};
