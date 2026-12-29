import Database from "better-sqlite3";

type DatabaseInstance = InstanceType<typeof Database>;
import { drizzle } from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import { eq, and, desc, asc, sql, count, sum, avg, max, min, like, or, isNull, not, type SQL } from "drizzle-orm";
import path from "path";
import fs from "fs";
import {
  users,
  garmentCategories,
  customers,
  customerMeasurements,
  measurementHistory,
  stitchingOrders,
  orderItems,
  orderStatusHistory,
  deliveries,
  payments,
  businessSettings,
  orderTrackingAccess,
  orderTrackingAccessLog,
  type NewCustomer,
  type NewCustomerMeasurement,
  type NewStitchingOrder,
  type NewPayment,
  type NewDelivery,
  type NewGarmentCategory,
  type Customer,
  type StitchingOrder,
  type Payment,
  type Delivery,
  type OrderTrackingAccess,
  type OrderTrackingAccessLog,
} from "@/db/schema";
import { demoCustomers, demoOrders, demoPayments, demoDeliveries, demoMeasurements } from "@/data/demoData";

const DB_PATH = path.join(process.cwd(), "prisma", "dev.db");

// Ensure the directory exists
const dbDir = path.dirname(DB_PATH);
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

// Singleton pattern for database client (important for serverless)
let dbInstance: ReturnType<typeof drizzle> | null = null;
let sqliteInstance: DatabaseInstance | null = null;

export function getDb() {
  if (dbInstance) return dbInstance;

  const sqlite = new Database(DB_PATH);
  sqlite.pragma("journal_mode = WAL");
  sqlite.pragma("foreign_keys = ON");

  // Initialize tables on first run
  initDatabaseSqlite(sqlite);

  sqliteInstance = sqlite;
  dbInstance = drizzle(sqlite);

  // Seed default data (idempotent, fire and forget)
  seedDefaultData().catch(console.error);

  return dbInstance;
}

function initDatabaseSqlite(sqlite: DatabaseInstance) {
  sqlite.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
      email TEXT NOT NULL UNIQUE,
      full_name TEXT NOT NULL,
      phone TEXT,
      is_active INTEGER DEFAULT 1 NOT NULL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      deleted_at TEXT
    );

    CREATE TABLE IF NOT EXISTS garment_categories (
      id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
      name TEXT NOT NULL UNIQUE,
      description TEXT,
      is_active INTEGER DEFAULT 1 NOT NULL,
      sort_order INTEGER DEFAULT 0 NOT NULL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS customers (
      id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
      full_name TEXT NOT NULL,
      phone TEXT NOT NULL,
      email TEXT,
      address TEXT,
      city TEXT,
      postal_code TEXT,
      notes TEXT,
      is_active INTEGER DEFAULT 1 NOT NULL,
      created_by TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      deleted_at TEXT,
      FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS customer_measurements (
      id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
      customer_id TEXT NOT NULL,
      garment_type TEXT NOT NULL,
      unit TEXT DEFAULT 'cm' NOT NULL,
      chest REAL,
      shoulder REAL,
      sleeve_length REAL,
      shirt_length REAL,
      neck REAL,
      waist REAL,
      cuff REAL,
      armhole REAL,
      hip REAL,
      thigh REAL,
      knee REAL,
      bottom REAL,
      inseam REAL,
      outseam REAL,
      rise REAL,
      jacket_length REAL,
      custom_fields TEXT DEFAULT '{}',
      notes TEXT,
      tailor_notes TEXT,
      fitting_preferences TEXT,
      recorded_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      deleted_at TEXT,
      FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS measurement_history (
      id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
      measurement_id TEXT NOT NULL,
      customer_id TEXT NOT NULL,
      snapshot TEXT NOT NULL DEFAULT '{}',
      changed_by TEXT,
      changed_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      change_reason TEXT,
      FOREIGN KEY (measurement_id) REFERENCES customer_measurements(id) ON DELETE CASCADE,
      FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE,
      FOREIGN KEY (changed_by) REFERENCES users(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS stitching_orders (
      id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
      order_number TEXT NOT NULL UNIQUE,
      customer_id TEXT NOT NULL,
      garment_type TEXT NOT NULL,
      measurement_id TEXT,
      status TEXT DEFAULT 'draft' NOT NULL,
      expected_delivery TEXT NOT NULL,
      actual_delivery TEXT,
      total_amount REAL DEFAULT 0 NOT NULL,
      deposit_amount REAL DEFAULT 0 NOT NULL,
      notes TEXT,
      created_by TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      deleted_at TEXT,
      FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE RESTRICT,
      FOREIGN KEY (measurement_id) REFERENCES customer_measurements(id) ON DELETE SET NULL,
      FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS order_items (
      id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
      order_id TEXT NOT NULL,
      garment_type TEXT NOT NULL,
      quantity INTEGER DEFAULT 1 NOT NULL,
      unit_price REAL NOT NULL,
      notes TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (order_id) REFERENCES stitching_orders(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS order_status_history (
      id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
      order_id TEXT NOT NULL,
      previous_status TEXT,
      new_status TEXT NOT NULL,
      changed_by TEXT,
      changed_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      reason TEXT,
      FOREIGN KEY (order_id) REFERENCES stitching_orders(id) ON DELETE CASCADE,
      FOREIGN KEY (changed_by) REFERENCES users(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS deliveries (
      id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
      order_id TEXT NOT NULL,
      customer_name TEXT NOT NULL,
      customer_phone TEXT NOT NULL,
      delivery_address TEXT NOT NULL,
      expected_delivery TEXT NOT NULL,
      actual_delivery TEXT,
      status TEXT DEFAULT 'pending' NOT NULL,
      notes TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (order_id) REFERENCES stitching_orders(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS payments (
      id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
      order_id TEXT NOT NULL,
      order_number TEXT NOT NULL,
      customer_name TEXT NOT NULL,
      customer_phone TEXT,
      amount REAL NOT NULL,
      method TEXT NOT NULL,
      payment_type TEXT NOT NULL,
      paid_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      receipt_number TEXT NOT NULL UNIQUE,
      transaction_reference TEXT,
      notes TEXT,
      is_refunded INTEGER DEFAULT 0 NOT NULL,
      refunded_at TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (order_id) REFERENCES stitching_orders(id) ON DELETE RESTRICT
    );

    CREATE TABLE IF NOT EXISTS business_settings (
      id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
      studio_name TEXT NOT NULL,
      phone TEXT,
      email TEXT,
      address TEXT,
      city TEXT,
      postal_code TEXT,
      currency TEXT DEFAULT 'INR' NOT NULL,
      tax_rate REAL DEFAULT 0 NOT NULL,
      updated_by TEXT,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (updated_by) REFERENCES users(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS order_tracking_access (
      id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
      order_id TEXT NOT NULL,
      customer_id TEXT NOT NULL,
      token TEXT NOT NULL UNIQUE,
      expires_at TEXT NOT NULL,
      revoked_at TEXT,
      access_count INTEGER DEFAULT 0 NOT NULL,
      last_accessed_at TEXT,
      ip TEXT,
      user_agent TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (order_id) REFERENCES stitching_orders(id) ON DELETE CASCADE,
      FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS order_tracking_access_log (
      id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
      tracking_access_id TEXT NOT NULL,
      order_id TEXT NOT NULL,
      customer_id TEXT NOT NULL,
      accessed_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      ip TEXT,
      user_agent TEXT,
      success INTEGER DEFAULT 1 NOT NULL,
      FOREIGN KEY (tracking_access_id) REFERENCES order_tracking_access(id) ON DELETE CASCADE,
      FOREIGN KEY (order_id) REFERENCES stitching_orders(id) ON DELETE CASCADE,
      FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS users_email_idx ON users(email);
    CREATE INDEX IF NOT EXISTS users_is_active_idx ON users(is_active);
    CREATE INDEX IF NOT EXISTS garment_categories_name_idx ON garment_categories(name);
    CREATE INDEX IF NOT EXISTS garment_categories_is_active_idx ON garment_categories(is_active);
    CREATE INDEX IF NOT EXISTS customers_phone_idx ON customers(phone);
    CREATE INDEX IF NOT EXISTS customers_is_active_idx ON customers(is_active);
    CREATE INDEX IF NOT EXISTS customers_created_by_idx ON customers(created_by);
    CREATE INDEX IF NOT EXISTS customer_measurements_customer_id_idx ON customer_measurements(customer_id);
    CREATE INDEX IF NOT EXISTS customer_measurements_garment_type_idx ON customer_measurements(garment_type);
    CREATE INDEX IF NOT EXISTS customer_measurements_recorded_at_idx ON customer_measurements(recorded_at);
    CREATE INDEX IF NOT EXISTS stitching_orders_order_number_idx ON stitching_orders(order_number);
    CREATE INDEX IF NOT EXISTS stitching_orders_customer_id_idx ON stitching_orders(customer_id);
    CREATE INDEX IF NOT EXISTS stitching_orders_status_idx ON stitching_orders(status);
    CREATE INDEX IF NOT EXISTS stitching_orders_expected_delivery_idx ON stitching_orders(expected_delivery);
    CREATE INDEX IF NOT EXISTS order_items_order_id_idx ON order_items(order_id);
    CREATE INDEX IF NOT EXISTS order_status_history_order_id_idx ON order_status_history(order_id);
    CREATE INDEX IF NOT EXISTS order_status_history_changed_at_idx ON order_status_history(changed_at);
    CREATE INDEX IF NOT EXISTS deliveries_order_id_idx ON deliveries(order_id);
    CREATE INDEX IF NOT EXISTS deliveries_status_idx ON deliveries(status);
    CREATE INDEX IF NOT EXISTS deliveries_expected_delivery_idx ON deliveries(expected_delivery);
    CREATE INDEX IF NOT EXISTS payments_order_id_idx ON payments(order_id);
    CREATE INDEX IF NOT EXISTS payments_receipt_number_idx ON payments(receipt_number);
    CREATE INDEX IF NOT EXISTS payments_paid_at_idx ON payments(paid_at);
    CREATE INDEX IF NOT EXISTS payments_method_idx ON payments(method);
    CREATE INDEX IF NOT EXISTS payments_payment_type_idx ON payments(payment_type);
    CREATE INDEX IF NOT EXISTS order_tracking_access_token_idx ON order_tracking_access(token);
    CREATE INDEX IF NOT EXISTS order_tracking_access_order_id_idx ON order_tracking_access(order_id);
    CREATE INDEX IF NOT EXISTS order_tracking_access_customer_id_idx ON order_tracking_access(customer_id);
    CREATE INDEX IF NOT EXISTS order_tracking_access_expires_at_idx ON order_tracking_access(expires_at);
    CREATE INDEX IF NOT EXISTS order_tracking_access_log_access_id_idx ON order_tracking_access_log(tracking_access_id);
    CREATE INDEX IF NOT EXISTS order_tracking_access_log_order_id_idx ON order_tracking_access_log(order_id);
    CREATE INDEX IF NOT EXISTS order_tracking_access_log_accessed_at_idx ON order_tracking_access_log(accessed_at);
  `);
}

export function getSqlite() {
  if (!sqliteInstance) {
    getDb(); // initialize
  }
  return sqliteInstance!;
}

// ============================================================================
// Customer Queries
// ============================================================================

export async function listCustomers(filters?: {
  search?: string;
  isActive?: boolean;
  sortBy?: string;
  sortDir?: "asc" | "desc";
  page?: number;
  limit?: number;
}) {
  const database = getDb();
  const { search, isActive, sortBy = "created_at", sortDir = "desc", page = 1, limit = 10 } = filters || {};

  const conditions: any[] = [];
  if (isActive !== undefined) {
    conditions.push(eq(customers.is_active, isActive));
  }
  if (search) {
    conditions.push(
      or(
        like(customers.full_name, `%${search}%`) as SQL<unknown>,
        like(customers.phone, `%${search}%`) as SQL<unknown>,
        like(customers.email, `%${search}%`) as SQL<unknown>,
        like(customers.city, `%${search}%`) as SQL<unknown>
      )
    );
  }
  if (conditions.length > 0) {
    conditions.push(isNull(customers.deleted_at));
  } else {
    conditions.push(isNull(customers.deleted_at));
  }

  const offset = (page - 1) * limit;
  const orderColumn = sortBy === "name" ? customers.full_name : sortBy === "orders" ? customers.full_name : customers.created_at;
  const orderFn = sortDir === "asc" ? asc : desc;

  const results = await database
    .select()
    .from(customers)
    .where(and(...conditions))
    .orderBy(orderFn(orderColumn))
    .limit(limit)
    .offset(offset);

  const [{ count: customerCount }] = await database
    .select({ count: count() })
    .from(customers)
    .where(and(...conditions));

  return { customers: results, total: Number(customerCount), page, limit };
}

export async function getCustomer(id: string) {
  const database = getDb();
  const result = await database
    .select()
    .from(customers)
    .where(and(eq(customers.id, id), isNull(customers.deleted_at)))
    .limit(1);
  return result[0] || null;
}

export async function createCustomer(data: NewCustomer & { createdBy?: string }) {
  const database = getDb();
  const result = await database.insert(customers).values(data).returning();
  return result[0];
}

export async function updateCustomer(id: string, data: Partial<NewCustomer>) {
  const database = getDb();
  const result = await database
    .update(customers)
    .set({ ...data, updated_at: new Date() })
    .where(eq(customers.id, id))
    .returning();
  return result[0] || null;
}

export async function deleteCustomer(id: string) {
  const database = getDb();
  const result = await database
    .update(customers)
    .set({ is_active: false, deleted_at: new Date(), updated_at: new Date() })
    .where(eq(customers.id, id))
    .returning();
  return result[0] || null;
}

export async function getCustomerStats() {
  const database = getDb();
  const total = await database.select({ count: count() }).from(customers).where(isNull(customers.deleted_at));
  const active = await database
    .select({ count: count() })
    .from(customers)
    .where(and(eq(customers.is_active, true), isNull(customers.deleted_at)));
  const inactive = await database
    .select({ count: count() })
    .from(customers)
    .where(and(eq(customers.is_active, false), isNull(customers.deleted_at)));
  return {
    total: Number(total[0].count),
    active: Number(active[0].count),
    inactive: Number(inactive[0].count),
  };
}

// ============================================================================
// Measurement Queries
// ============================================================================

export async function listMeasurements(filters?: {
  customerId?: string;
  garmentType?: string;
  search?: string;
  page?: number;
  limit?: number;
}) {
  const database = getDb();
  const { customerId, garmentType, search, page = 1, limit = 10 } = filters || {};

  const conditions: SQL<unknown>[] = [isNull(customerMeasurements.deleted_at)];
  if (customerId) conditions.push(eq(customerMeasurements.customer_id, customerId));
  if (garmentType) conditions.push(eq(customerMeasurements.garment_type, garmentType));
  if (search) {
    conditions.push(
      or(
        like(customerMeasurements.garment_type, `%${search}%`) as any,
        like(customerMeasurements.notes, `%${search}%`) as any
      ) as SQL
    );
  }

  const offset = (page - 1) * limit;
  const results = await database
    .select()
    .from(customerMeasurements)
    .where(and(...conditions))
    .orderBy(desc(customerMeasurements.recorded_at))
    .limit(limit)
    .offset(offset);

  const [{ count: measurementCount }] = await database
    .select({ count: count() })
    .from(customerMeasurements)
    .where(and(...conditions));

  return { measurements: results, total: Number(measurementCount), page, limit };
}

export async function getMeasurement(id: string) {
  const database = getDb();
  const result = await database
    .select()
    .from(customerMeasurements)
    .where(and(eq(customerMeasurements.id, id), isNull(customerMeasurements.deleted_at)))
    .limit(1);
  return result[0] || null;
}

export async function createMeasurement(data: NewCustomerMeasurement & { changedBy?: string }) {
  const database = getDb();
  // Start transaction for measurement + history
  const result = await database.insert(customerMeasurements).values(data).returning();
  const measurement = result[0];

  // Create history snapshot
  await database.insert(measurementHistory).values({
    measurement_id: measurement.id,
    customer_id: measurement.customer_id,
    snapshot: JSON.stringify(measurement),
    changed_by: data.changedBy,
    change_reason: "Initial measurement recorded",
  });

  return measurement;
}

export async function updateMeasurement(id: string, data: Partial<NewCustomerMeasurement>, changedBy?: string) {
  const database = getDb();
  // Get existing for history snapshot
  const existing = await getMeasurement(id);
  if (!existing) return null;

  // Create history snapshot before update
  await database.insert(measurementHistory).values({
    measurement_id: existing.id,
    customer_id: existing.customer_id,
    snapshot: JSON.stringify(existing),
    changed_by: changedBy,
    change_reason: "Measurement updated",
  });

  const result = await database
    .update(customerMeasurements)
    .set({ ...data, updated_at: new Date() })
    .where(eq(customerMeasurements.id, id))
    .returning();
  return result[0] || null;
}

export async function deleteMeasurement(id: string) {
  const database = getDb();
  const result = await database
    .update(customerMeasurements)
    .set({ deleted_at: new Date(), updated_at: new Date() })
    .where(eq(customerMeasurements.id, id))
    .returning();
  return result[0] || null;
}

export async function getMeasurementHistory(measurementId: string) {
  const database = getDb();
  return await database
    .select()
    .from(measurementHistory)
    .where(eq(measurementHistory.measurement_id, measurementId))
    .orderBy(desc(measurementHistory.changed_at));
}

// ============================================================================
// Order Queries
// ============================================================================

export async function listOrders(filters?: {
  customerId?: string;
  status?: string;
  garmentType?: string;
  search?: string;
  overdueOnly?: boolean;
  dateFrom?: Date;
  dateTo?: Date;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortDir?: "asc" | "desc";
}) {
  const database = getDb();
  const {
    customerId,
    status,
    garmentType,
    search,
    overdueOnly,
    dateFrom,
    dateTo,
    page = 1,
    limit = 10,
    sortBy = "created_at",
    sortDir = "desc",
  } = filters || {};

  const conditions: any[] = [isNull(stitchingOrders.deleted_at)];
  if (customerId) conditions.push(eq(stitchingOrders.customer_id, customerId));
  if (status) conditions.push(eq(stitchingOrders.status, status));
  if (garmentType) conditions.push(eq(stitchingOrders.garment_type, garmentType));
  if (overdueOnly) {
    conditions.push(sql`${stitchingOrders.expected_delivery} < ${new Date().toISOString()}` as any);
    conditions.push(sql`${stitchingOrders.status} != 'delivered'` as any);
    conditions.push(sql`${stitchingOrders.status} != 'cancelled'` as any);
  }
  if (dateFrom) conditions.push(sql`${stitchingOrders.created_at} >= ${dateFrom.toISOString()}` as any);
  if (dateTo) conditions.push(sql`${stitchingOrders.created_at} <= ${dateTo.toISOString()}` as any);
  if (search) {
    conditions.push(
      or(
        like(stitchingOrders.order_number, `%${search}%`) as any,
        like(stitchingOrders.garment_type, `%${search}%`) as any,
        like(stitchingOrders.notes, `%${search}%`) as any
      )
    );
  }

  const offset = (page - 1) * limit;
  const orderColumn =
    sortBy === "createdAt" ? stitchingOrders.created_at : sortBy === "totalAmount" ? stitchingOrders.total_amount : sortBy === "expectedDelivery" ? stitchingOrders.expected_delivery : sortBy === "garmentType" ? stitchingOrders.garment_type : stitchingOrders.created_at;
  const orderFn = sortDir === "asc" ? asc : desc;

  const results = await database
    .select()
    .from(stitchingOrders)
    .where(and(...conditions))
    .orderBy(orderFn(orderColumn))
    .limit(limit)
    .offset(offset);

  const [{ count: orderCount }] = await database
    .select({ count: count() })
    .from(stitchingOrders)
    .where(and(...conditions));

  // Derive payment info for each order
  const ordersWithPayments = await Promise.all(
    results.map(async (order) => {
      const orderPayments = await database
        .select()
        .from(payments)
        .where(and(eq(payments.order_id, order.id), eq(payments.is_refunded, false)));
      const totalPaid = orderPayments.reduce((sum, p) => sum + p.amount, 0);
      const outstanding = Math.max(0, order.total_amount - totalPaid);
      let paymentStatus: "unpaid" | "partial" | "paid" = "unpaid";
      if (order.total_amount > 0 && totalPaid >= order.total_amount - 0.01) {
        paymentStatus = "paid";
      } else if (totalPaid > 0.01) {
        paymentStatus = "partial";
      }
      return { ...order, total_paid: totalPaid, outstanding, payment_status: paymentStatus };
    })
  );

  return { orders: ordersWithPayments, total: Number(orderCount), page, limit };
}

export async function getOrder(id: string) {
  const database = getDb();
  const result = await database
    .select()
    .from(stitchingOrders)
    .where(and(eq(stitchingOrders.id, id), isNull(stitchingOrders.deleted_at)))
    .limit(1);
  if (!result[0]) return null;

  const order = result[0];
  const orderPayments = await database
    .select()
    .from(payments)
    .where(and(eq(payments.order_id, order.id), eq(payments.is_refunded, false)));
  const totalPaid = orderPayments.reduce((sum, p) => sum + p.amount, 0);
  const outstanding = Math.max(0, order.total_amount - totalPaid);
  let paymentStatus: "unpaid" | "partial" | "paid" = "unpaid";
  if (order.total_amount > 0 && totalPaid >= order.total_amount - 0.01) {
    paymentStatus = "paid";
  } else if (totalPaid > 0.01) {
    paymentStatus = "partial";
  }

  const orderItemsList = await database
    .select()
    .from(orderItems)
    .where(eq(orderItems.order_id, order.id));

  const deliveriesList = await database
    .select()
    .from(deliveries)
    .where(eq(deliveries.order_id, order.id));

  const statusHistory = await database
    .select()
    .from(orderStatusHistory)
    .where(eq(orderStatusHistory.order_id, order.id))
    .orderBy(desc(orderStatusHistory.changed_at));

  return {
    ...order,
    total_paid: totalPaid,
    outstanding,
    payment_status: paymentStatus,
    items: orderItemsList,
    deliveries: deliveriesList,
    status_history: statusHistory,
  };
}

export async function createOrder(data: NewStitchingOrder & { createdBy?: string }) {
  const database = getDb();
  // Generate unique order number
  const year = new Date().getFullYear();
  let orderNumber: string;
  let attempts = 0;
  let existing: any[] = [];
  do {
    const seq = Math.floor(Math.random() * 9000) + 1000;
    orderNumber = `IMR-${year}-${seq}`;
    existing = await database
      .select({ id: stitchingOrders.id })
      .from(stitchingOrders)
      .where(eq(stitchingOrders.order_number, orderNumber))
      .limit(1);
    attempts++;
  } while (existing.length > 0 && attempts < 10);

  // Convert expected_delivery string to Date if needed
  const insertData: any = { ...data, order_number: orderNumber };
  if (insertData.expected_delivery && typeof insertData.expected_delivery === 'string') {
    insertData.expected_delivery = new Date(insertData.expected_delivery);
  }

  const result = await database
    .insert(stitchingOrders)
    .values(insertData)
    .returning();
  const order = result[0];

  // Create initial status history
  await database.insert(orderStatusHistory).values({
    order_id: order.id,
    previous_status: null,
    new_status: order.status,
    changed_by: data.createdBy,
    reason: "Order created",
  });

  return order;
}

export async function updateOrder(id: string, data: Partial<NewStitchingOrder>) {
  const database = getDb();
  const setData: any = { ...data, updated_at: new Date() };
  if (setData.expected_delivery && typeof setData.expected_delivery === 'string') {
    setData.expected_delivery = new Date(setData.expected_delivery);
  }
  const result = await database
    .update(stitchingOrders)
    .set(setData)
    .where(eq(stitchingOrders.id, id))
    .returning();
  return result[0] || null;
}

export async function updateOrderStatus(id: string, status: string, changedBy?: string, reason?: string) {
  const database = getDb();
  const existing = await getOrder(id);
  if (!existing) return null;

  const result = await database
    .update(stitchingOrders)
    .set({ status, updated_at: new Date() })
    .where(eq(stitchingOrders.id, id))
    .returning();

  // Create status history record
  await database.insert(orderStatusHistory).values({
    order_id: id,
    previous_status: existing.status,
    new_status: status,
    changed_by: changedBy,
    reason: reason,
  });

  return result[0];
}

export async function deleteOrder(id: string) {
  const database = getDb();
  const result = await database
    .update(stitchingOrders)
    .set({ deleted_at: new Date(), updated_at: new Date() })
    .where(eq(stitchingOrders.id, id))
    .returning();
  return result[0] || null;
}

// ============================================================================
// Payment Queries
// ============================================================================

export async function listPayments(filters?: {
  orderId?: string;
  customerId?: string;
  method?: string;
  paymentType?: string;
  page?: number;
  limit?: number;
}) {
  const database = getDb();
  const { orderId, customerId, method, paymentType, page = 1, limit = 10 } = filters || {};

  const conditions = [eq(payments.is_refunded, false)];
  if (orderId) conditions.push(eq(payments.order_id, orderId));
  if (method) conditions.push(eq(payments.method, method));
  if (paymentType) conditions.push(eq(payments.payment_type, paymentType));

  const offset = (page - 1) * limit;
  const results = await database
    .select()
    .from(payments)
    .where(and(...conditions))
    .orderBy(desc(payments.paid_at))
    .limit(limit)
    .offset(offset);

  const [{ count: paymentCount }] = await database.select({ count: count() }).from(payments).where(and(...conditions));

  return { payments: results, total: Number(paymentCount), page, limit };
}

export async function getPayment(id: string) {
  const database = getDb();
  const result = await database
    .select()
    .from(payments)
    .where(eq(payments.id, id))
    .limit(1);
  return result[0] || null;
}

export async function createPayment(data: Omit<NewPayment, 'receipt_number'> & { createdBy?: string }) {
  const database = getDb();
  // Validate amount doesn't exceed outstanding
  const order = await getOrder(data.order_id);
  if (!order) throw new Error("Order not found");

  const existingPaid = await database
    .select()
    .from(payments)
    .where(and(eq(payments.order_id, data.order_id), eq(payments.is_refunded, false)));
  const totalPaid = existingPaid.reduce((sum, p) => sum + p.amount, 0);
  const outstanding = Math.max(0, order.total_amount - totalPaid);

  if (data.payment_type !== "refund" && data.amount <= 0) {
    throw new Error("Payment amount must be greater than zero");
  }

  if (data.payment_type !== "refund" && data.amount > outstanding + 0.01) {
    throw new Error(`Payment amount exceeds outstanding balance of ₹${outstanding.toLocaleString("en-IN")}`);
  }

  const receiptNumber = `RCP-${new Date().getFullYear()}-${Math.floor(Math.random() * 9000) + 1000}`;

  const result = await database
    .insert(payments)
    .values({ ...data, receipt_number: receiptNumber })
    .returning();
  return result[0];
}

export async function refundPayment(id: string) {
  const database = getDb();
  const result = await database
    .update(payments)
    .set({ is_refunded: true, refunded_at: new Date() })
    .where(eq(payments.id, id))
    .returning();
  return result[0] || null;
}

export async function getPaymentSummary(orderId: string) {
  const database = getDb();
  const order = await getOrder(orderId);
  if (!order) return null;

  const orderPayments = await database
    .select()
    .from(payments)
    .where(and(eq(payments.order_id, orderId), eq(payments.is_refunded, false)));
  const totalPaid = orderPayments.reduce((sum, p) => sum + p.amount, 0);
  const outstanding = Math.max(0, order.total_amount - totalPaid);

  let status: "unpaid" | "partial" | "paid" = "unpaid";
  if (order.total_amount > 0 && totalPaid >= order.total_amount - 0.01) {
    status = "paid";
  } else if (totalPaid > 0.01) {
    status = "partial";
  }

  return {
    orderId,
    orderNumber: order.order_number,
    customerName: order.customer_id, // Will be joined with customer name in API
    totalAmount: order.total_amount,
    totalPaid,
    outstanding,
    status,
  };
}

export async function getPaymentStats() {
  const database = getDb();
  const allPayments = await database.select().from(payments).where(eq(payments.is_refunded, false));
  const allOrders = await database.select().from(stitchingOrders).where(isNull(stitchingOrders.deleted_at));

  const totalReceived = allPayments.reduce((sum, p) => sum + p.amount, 0);
  const totalOrderValue = allOrders.reduce((sum, o) => sum + o.total_amount, 0);

  let fullyPaid = 0, partiallyPaid = 0, unpaid = 0;
  for (const order of allOrders) {
    const orderPayments = allPayments.filter((p) => p.order_id === order.id);
    const paid = orderPayments.reduce((sum, p) => sum + p.amount, 0);
    if (order.total_amount <= 0) continue;
    if (paid >= order.total_amount - 0.01) fullyPaid++;
    else if (paid > 0.01) partiallyPaid++;
    else unpaid++;
  }

  const totalPending = allOrders.reduce((sum, order) => {
    const orderPayments = allPayments.filter((p) => p.order_id === order.id);
    const paid = orderPayments.reduce((sum, p) => sum + p.amount, 0);
    return sum + Math.max(0, order.total_amount - paid);
  }, 0);

  const today = new Date();
  const todayKey = today.toISOString().slice(0, 10);
  const receivedToday = allPayments
    .filter((p) => p.paid_at && p.paid_at.toISOString().slice(0, 10) === todayKey)
    .reduce((sum, p) => sum + p.amount, 0);

  return {
    totalOrderValue,
    totalReceived,
    totalPending,
    receivedToday,
    receivedThisMonth: totalReceived, // Simplified
    fullyPaidOrders: fullyPaid,
    partiallyPaidOrders: partiallyPaid,
    unpaidOrders: unpaid,
  };
}

// ============================================================================
// Delivery Queries
// ============================================================================

export async function listDeliveries(filters?: {
  status?: string;
  orderId?: string;
  page?: number;
  limit?: number;
}) {
  const database = getDb();
  const { status, orderId, page = 1, limit = 10 } = filters || {};

  const conditions = [];
  if (status) conditions.push(eq(deliveries.status, status));
  if (orderId) conditions.push(eq(deliveries.order_id, orderId));

  const offset = (page - 1) * limit;
  const results = await database
    .select()
    .from(deliveries)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(asc(deliveries.expected_delivery))
    .limit(limit)
    .offset(offset);

  const [{ count: deliveryCount }] = await database
    .select({ count: count() })
    .from(deliveries)
    .where(conditions.length > 0 ? and(...conditions) : undefined);

  return { deliveries: results, total: Number(deliveryCount), page, limit };
}

export async function getDelivery(id: string) {
  const database = getDb();
  const result = await database
    .select()
    .from(deliveries)
    .where(eq(deliveries.id, id))
    .limit(1);
  return result[0] || null;
}

export async function createDelivery(data: NewDelivery) {
  const database = getDb();
  const result = await database.insert(deliveries).values(data).returning();
  return result[0];
}

export async function updateDelivery(id: string, data: Partial<NewDelivery>) {
  const database = getDb();
  const result = await database
    .update(deliveries)
    .set({ ...data, updated_at: new Date() })
    .where(eq(deliveries.id, id))
    .returning();
  return result[0] || null;
}

export async function markDeliveryDelivered(id: string, deliveredAt?: Date) {
  const database = getDb();
  const actual = deliveredAt || new Date();
  const result = await database
    .update(deliveries)
    .set({ status: "delivered", actual_delivery: actual, updated_at: new Date() })
    .where(eq(deliveries.id, id))
    .returning();

  if (result[0]) {
    // Sync order status
    await database
      .update(stitchingOrders)
      .set({ status: "delivered", actual_delivery: actual, updated_at: new Date() })
      .where(eq(stitchingOrders.id, result[0].order_id));

    // Add status history
    await database.insert(orderStatusHistory).values({
      order_id: result[0].order_id,
      previous_status: "ready",
      new_status: "delivered",
      changed_at: actual,
      reason: "Delivery confirmed",
    });
  }

  return result[0] || null;
}

// ============================================================================
// Garment Category Queries
// ============================================================================

export async function listGarmentCategories() {
  const database = getDb();
  return await database
    .select()
    .from(garmentCategories)
    .where(eq(garmentCategories.is_active, true))
    .orderBy(asc(garmentCategories.sort_order));
}

export async function createGarmentCategory(data: NewGarmentCategory) {
  const database = getDb();
  const result = await database.insert(garmentCategories).values(data).returning();
  return result[0];
}

// ============================================================================
// Business Settings Queries
// ============================================================================

export async function getBusinessSettings() {
  const database = getDb();
  const result = await database.select().from(businessSettings).limit(1);
  return result[0] || null;
}

export async function updateBusinessSettings(data: Partial<typeof businessSettings.$inferInsert>) {
  const database = getDb();
  const existing = await getBusinessSettings();
  if (existing) {
    const result = await database
      .update(businessSettings)
      .set({ ...data, updated_at: new Date() })
      .where(eq(businessSettings.id, existing.id))
      .returning();
    return result[0];
  } else {
    const result = await database.insert(businessSettings).values(data as any).returning();
    return result[0];
  }
}

// ============================================================================
// Dashboard Stats
// ============================================================================

export async function getDashboardStats() {
  const database = getDb();
  const now = new Date();
  const todayKey = now.toISOString().slice(0, 10);

  // Total customers
  const totalCustomers = await database
    .select({ count: count() })
    .from(customers)
    .where(and(eq(customers.is_active, true), isNull(customers.deleted_at)));

  // All orders for calculations
  const allOrders = await database.select().from(stitchingOrders).where(isNull(stitchingOrders.deleted_at));
  const totalOrders = allOrders.length;
  const allPayments = await database.select().from(payments).where(eq(payments.is_refunded, false));

  const activeOrders = allOrders.filter(
    (o) => o.status !== "delivered" && o.status !== "cancelled" && o.status !== "draft"
  ).length;
  const completedOrders = allOrders.filter((o) => o.status === "delivered").length;

  // Upcoming deliveries
  const upcomingDeliveries = allOrders.filter(
    (o) => o.expected_delivery && new Date(o.expected_delivery) > now && o.status !== "delivered" && o.status !== "cancelled"
  ).length;

  // Pending payments
  let pendingPayments = 0;
  for (const order of allOrders) {
    const orderPayments = allPayments.filter((p) => p.order_id === order.id);
    const paid = orderPayments.reduce((sum, p) => sum + p.amount, 0);
    pendingPayments += Math.max(0, order.total_amount - paid);
  }

  // Total order value
  const totalOrderValue = allOrders.reduce((sum, o) => sum + o.total_amount, 0);
  const totalReceived = allPayments.reduce((sum, p) => sum + p.amount, 0);

  return {
    totalCustomers: Number(totalCustomers[0].count),
    totalOrders,
    activeOrders,
    completedOrders,
    upcomingDeliveries,
    pendingPayments,
    totalOrderValue,
    totalReceived,
    outstanding: Math.max(0, totalOrderValue - totalReceived),
  };
}

// ============================================================================
// Order Tracking Access Queries
// ============================================================================

export async function createOrderTrackingAccess(data: {
  orderId: string;
  customerId: string;
  expiresInDays?: number;
  ip?: string;
  userAgent?: string;
}) {
  const database = getDb();
  const token = crypto.randomUUID();
  const expiresAt = new Date(
    Date.now() + ((data.expiresInDays ?? 30) * 24 * 60 * 60 * 1000)
  );

  const result = await database
    .insert(orderTrackingAccess)
    .values({
      order_id: data.orderId,
      customer_id: data.customerId,
      token,
      expires_at: expiresAt,
      ip: data.ip,
      user_agent: data.userAgent,
    })
    .returning();
  return result[0];
}

export async function getOrderTrackingAccessByToken(token: string) {
  const database = getDb();
  const result = await database
    .select()
    .from(orderTrackingAccess)
    .where(eq(orderTrackingAccess.token, token))
    .limit(1);
  return result[0] || null;
}

export async function getOrderTrackingAccess(id: string) {
  const database = getDb();
  const result = await database
    .select()
    .from(orderTrackingAccess)
    .where(eq(orderTrackingAccess.id, id))
    .limit(1);
  return result[0] || null;
}

export async function listOrderTrackingAccess(filters?: {
  orderId?: string;
  customerId?: string;
  page?: number;
  limit?: number;
}) {
  const database = getDb();
  const { orderId, customerId, page = 1, limit = 20 } = filters || {};

  const conditions = [];
  if (orderId) conditions.push(eq(orderTrackingAccess.order_id, orderId));
  if (customerId) conditions.push(eq(orderTrackingAccess.customer_id, customerId));

  const offset = (page - 1) * limit;
  const results = await database
    .select()
    .from(orderTrackingAccess)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(orderTrackingAccess.created_at))
    .limit(limit)
    .offset(offset);

  const [{ count: totalCount }] = await database
    .select({ count: count() })
    .from(orderTrackingAccess)
    .where(conditions.length > 0 ? and(...conditions) : undefined);

  return { accesses: results, total: Number(totalCount), page, limit };
}

export async function revokeOrderTrackingAccess(id: string) {
  const database = getDb();
  const now = new Date();
  const result = await database
    .update(orderTrackingAccess)
    .set({ revoked_at: now, updated_at: now })
    .where(eq(orderTrackingAccess.id, id))
    .returning();
  return result[0] || null;
}

export async function recordOrderTrackingAccess(data: {
  trackingAccessId: string;
  orderId: string;
  customerId: string;
  ip?: string;
  userAgent?: string;
  success: boolean;
}) {
  const database = getDb();
  const existing = await database
    .select({ access_count: orderTrackingAccess.access_count })
    .from(orderTrackingAccess)
    .where(eq(orderTrackingAccess.id, data.trackingAccessId))
    .limit(1);
  const nextCount = Number((existing[0]?.access_count ?? 0)) + 1;

  const now = new Date();
  await database
    .update(orderTrackingAccess)
    .set({
      access_count: nextCount,
      last_accessed_at: now,
      updated_at: now,
    })
    .where(eq(orderTrackingAccess.id, data.trackingAccessId));

  await database.insert(orderTrackingAccessLog).values({
    tracking_access_id: data.trackingAccessId,
    order_id: data.orderId,
    customer_id: data.customerId,
    ip: data.ip,
    user_agent: data.userAgent,
    success: data.success,
  });
}

export async function getOrderTrackingAccessLogs(trackingAccessId: string) {
  const database = getDb();
  return await database
    .select()
    .from(orderTrackingAccessLog)
    .where(eq(orderTrackingAccessLog.tracking_access_id, trackingAccessId))
    .orderBy(desc(orderTrackingAccessLog.accessed_at));
}

// ============================================================================
// Seed default data
// ============================================================================

export async function seedDefaultData() {
  const database = getDb();

  // Seed default user if none exists
  const existingUsers = await database.select().from(users).limit(1);
  if (existingUsers.length === 0) {
    await database.insert(users).values({
      email: "admin@imranstudio.example.com",
      full_name: "Studio Admin",
      phone: "+91 00000 00000",
      is_active: true,
    });
  }

  // Seed garment categories if none exist
  const existingCategories = await database.select().from(garmentCategories).limit(1);
  if (existingCategories.length === 0) {
    const categories = [
      { name: "Shirt", description: "Formal and casual shirts", sort_order: 1 },
      { name: "T-Shirt", description: "Casual t-shirts", sort_order: 2 },
      { name: "Trouser", description: "Formal trousers", sort_order: 3 },
      { name: "Formal Pant", description: "Formal pants", sort_order: 4 },
      { name: "Kurta", description: "Traditional kurtas", sort_order: 5 },
      { name: "Suit", description: "Men's suits", sort_order: 6 },
      { name: "Blazer", description: "Blazers and sport coats", sort_order: 7 },
      { name: "Other", description: "Other garment types", sort_order: 8 },
    ];
    for (const cat of categories) {
      await database.insert(garmentCategories).values(cat);
    }
  }

  // Seed business settings if none exist
  const existingSettings = await database.select().from(businessSettings).limit(1);
  if (existingSettings.length === 0) {
    await database.insert(businessSettings).values({
      studio_name: "Imran Studio",
      phone: "+91 00000 00000",
      email: "info@imranstudio.example.com",
      address: "",
      city: "",
      postal_code: "",
      currency: "INR",
      tax_rate: 0,
    });
  }

  // Seed customers from demo data if none exist
  const existingCustomers = await database.select().from(customers).limit(1);
  const customerIdMap: Record<string, string> = {};
  if (existingCustomers.length === 0) {
    for (const demoCustomer of demoCustomers) {
      const result = await database
        .insert(customers)
        .values({
          full_name: demoCustomer.fullName,
          phone: demoCustomer.phone,
          email: demoCustomer.email,
          address: demoCustomer.address,
          city: demoCustomer.city,
          postal_code: demoCustomer.postalCode,
          notes: demoCustomer.notes,
          is_active: demoCustomer.isActive,
        })
        .returning();
      customerIdMap[demoCustomer.id] = result[0].id;
    }
  } else {
    // Build map from existing customers for relationship seeding
    const allCustomers = await database.select().from(customers);
    for (const c of allCustomers) {
      customerIdMap[c.id] = c.id;
    }
  }

  // Seed measurements from demo data if none exist
  const existingMeasurements = await database.select().from(customerMeasurements).limit(1);
  const measurementIdMap: Record<string, string> = {};
  if (existingMeasurements.length === 0) {
    for (const demoMeasurement of demoMeasurements) {
      const customerId = customerIdMap[demoMeasurement.customerId];
      if (!customerId) continue;
      const result = await database
        .insert(customerMeasurements)
        .values({
          customer_id: customerId,
          garment_type: demoMeasurement.garmentType,
          unit: demoMeasurement.unit,
          chest: demoMeasurement.chest,
          shoulder: demoMeasurement.shoulder,
          sleeve_length: demoMeasurement.sleeveLength,
          shirt_length: demoMeasurement.shirtLength,
          neck: demoMeasurement.neck,
          waist: demoMeasurement.waist,
          cuff: demoMeasurement.cuff,
          armhole: demoMeasurement.armhole,
          hip: demoMeasurement.hip,
          jacket_length: demoMeasurement.jacketLength,
          notes: demoMeasurement.notes,
          tailor_notes: demoMeasurement.tailorNotes,
          fitting_preferences: demoMeasurement.fittingPreferences,
        })
        .returning();
      measurementIdMap[demoMeasurement.id] = result[0].id;
    }
  } else {
    const allMeasurements = await database.select().from(customerMeasurements);
    for (const m of allMeasurements) {
      measurementIdMap[m.id] = m.id;
    }
  }

  // Seed orders from demo data if none exist
  const existingOrders = await database.select().from(stitchingOrders).limit(1);
  const orderIdMap: Record<string, string> = {};
  if (existingOrders.length === 0) {
    for (const demoOrder of demoOrders) {
      const customerId = customerIdMap[demoOrder.customerId];
      if (!customerId) continue;
      const measurementId = demoOrder.measurementId ? measurementIdMap[demoOrder.measurementId] : null;
      const result = await database
        .insert(stitchingOrders)
        .values({
          order_number: demoOrder.orderNumber,
          customer_id: customerId,
          garment_type: demoOrder.garmentType,
          measurement_id: measurementId,
          status: demoOrder.status,
          expected_delivery: demoOrder.expectedDelivery ? new Date(demoOrder.expectedDelivery) : Date.now(),
          actual_delivery: demoOrder.actualDelivery ? new Date(demoOrder.actualDelivery) : null,
          total_amount: demoOrder.totalAmount,
          deposit_amount: demoOrder.depositAmount,
          notes: demoOrder.notes,
        } as any)
        .returning();
      orderIdMap[demoOrder.id] = result[0].id;
    }
  } else {
    const allOrders = await database.select().from(stitchingOrders);
    for (const o of allOrders) {
      orderIdMap[o.id] = o.id;
    }
  }

  // Seed payments from demo data if none exist
  const existingPayments = await database.select().from(payments).limit(1);
  if (existingPayments.length === 0) {
    for (const demoPayment of demoPayments) {
      const orderId = orderIdMap[demoPayment.orderId];
      if (!orderId) continue;
      await database
        .insert(payments)
        .values({
          order_id: orderId,
          order_number: demoPayment.orderNumber,
          customer_name: demoPayment.customerName,
          customer_phone: demoPayment.customerPhone,
          amount: demoPayment.amount,
          method: demoPayment.method,
          payment_type: demoPayment.paymentType,
          paid_at: demoPayment.paidAt ? new Date(demoPayment.paidAt) : Date.now(),
          receipt_number: demoPayment.receiptNumber,
          transaction_reference: demoPayment.transactionReference,
          notes: demoPayment.notes,
          is_refunded: demoPayment.isRefunded,
          refunded_at: demoPayment.refundedAt ? new Date(demoPayment.refundedAt) : null,
        } as any);
    }
  }

  // Seed deliveries from demo data if none exist
  const existingDeliveries = await database.select().from(deliveries).limit(1);
  if (existingDeliveries.length === 0) {
    for (const demoDelivery of demoDeliveries) {
      const orderId = orderIdMap[demoDelivery.orderId];
      if (!orderId) continue;
      await database
        .insert(deliveries)
        .values({
          order_id: orderId,
          customer_name: demoDelivery.customerName,
          customer_phone: demoDelivery.customerPhone,
          delivery_address: demoDelivery.deliveryAddress,
          expected_delivery: demoDelivery.expectedDelivery ? new Date(demoDelivery.expectedDelivery) : Date.now(),
          actual_delivery: demoDelivery.actualDelivery ? new Date(demoDelivery.actualDelivery) : null,
          status: demoDelivery.status,
          notes: demoDelivery.notes,
        } as any);
    }
  }
}
