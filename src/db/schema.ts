import { pgTable, text, integer, real, timestamp, jsonb, boolean, index, unique } from "drizzle-orm/pg-core";
import { sqliteTable, text as sText, integer as sInteger, real as sReal, index as sIndex, unique as sUnique } from "drizzle-orm/sqlite-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Use SQLite for local development; schema is database-agnostic via Drizzle
// Tables are defined using sqliteTable for SQLite compatibility

export const users = sqliteTable(
  "users",
  {
    id: sText("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    email: sText("email").notNull().unique(),
    full_name: sText("full_name").notNull(),
    phone: sText("phone"),
    is_active: sInteger("is_active", { mode: "boolean" }).default(true).notNull(),
    created_at: sInteger("created_at", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
    updated_at: sInteger("updated_at", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
    deleted_at: sInteger("deleted_at", { mode: "timestamp" }),
  },
  (table) => ({
    emailIdx: sIndex("users_email_idx").on(table.email),
    isActiveIdx: sIndex("users_is_active_idx").on(table.is_active),
  })
);

export const garmentCategories = sqliteTable(
  "garment_categories",
  {
    id: sText("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    name: sText("name").notNull().unique(),
    description: sText("description"),
    is_active: sInteger("is_active", { mode: "boolean" }).default(true).notNull(),
    sort_order: sInteger("sort_order").default(0).notNull(),
    created_at: sInteger("created_at", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
    updated_at: sInteger("updated_at", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
  },
  (table) => ({
    nameIdx: sIndex("garment_categories_name_idx").on(table.name),
    isActiveIdx: sIndex("garment_categories_is_active_idx").on(table.is_active),
  })
);

export const customers = sqliteTable(
  "customers",
  {
    id: sText("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    full_name: sText("full_name").notNull(),
    phone: sText("phone").notNull(),
    email: sText("email"),
    address: sText("address"),
    city: sText("city"),
    postal_code: sText("postal_code"),
    notes: sText("notes"),
    is_active: sInteger("is_active", { mode: "boolean" }).default(true).notNull(),
    created_by: sText("created_by").references((): any => users.id),
    created_at: sInteger("created_at", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
    updated_at: sInteger("updated_at", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
    deleted_at: sInteger("deleted_at", { mode: "timestamp" }),
  },
  (table) => ({
    phoneIdx: sIndex("customers_phone_idx").on(table.phone),
    isActiveIdx: sIndex("customers_is_active_idx").on(table.is_active),
    createdByIdx: sIndex("customers_created_by_idx").on(table.created_by),
  })
);

export const customerMeasurements = sqliteTable(
  "customer_measurements",
  {
    id: sText("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    customer_id: sText("customer_id")
      .notNull()
      .references(() => customers.id, { onDelete: "cascade" }),
    garment_type: sText("garment_type").notNull(),
    unit: sText("unit").default("cm").notNull(),
    chest: sReal("chest"),
    shoulder: sReal("shoulder"),
    sleeve_length: sReal("sleeve_length"),
    shirt_length: sReal("shirt_length"),
    neck: sReal("neck"),
    waist: sReal("waist"),
    cuff: sReal("cuff"),
    armhole: sReal("armhole"),
    hip: sReal("hip"),
    thigh: sReal("thigh"),
    knee: sReal("knee"),
    bottom: sReal("bottom"),
    inseam: sReal("inseam"),
    outseam: sReal("outseam"),
    rise: sReal("rise"),
    jacket_length: sReal("jacket_length"),
    custom_fields: sText("custom_fields").default("{}"),
    notes: sText("notes"),
    tailor_notes: sText("tailor_notes"),
    fitting_preferences: sText("fitting_preferences"),
    recorded_at: sInteger("recorded_at", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
    updated_at: sInteger("updated_at", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
    deleted_at: sInteger("deleted_at", { mode: "timestamp" }),
  },
  (table) => ({
    customerIdIdx: sIndex("customer_measurements_customer_id_idx").on(table.customer_id),
    garmentTypeIdx: sIndex("customer_measurements_garment_type_idx").on(table.garment_type),
    recordedAtIdx: sIndex("customer_measurements_recorded_at_idx").on(table.recorded_at),
  })
);

export const measurementHistory = sqliteTable(
  "measurement_history",
  {
    id: sText("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    measurement_id: sText("measurement_id")
      .notNull()
      .references(() => customerMeasurements.id, { onDelete: "cascade" }),
    customer_id: sText("customer_id")
      .notNull()
      .references(() => customers.id, { onDelete: "cascade" }),
    snapshot: sText("snapshot").notNull().default("{}"),
    changed_by: sText("changed_by").references((): any => users.id),
    changed_at: sInteger("changed_at", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
    change_reason: sText("change_reason"),
  },
  (table) => ({
    measurementIdIdx: sIndex("measurement_history_measurement_id_idx").on(table.measurement_id),
    customerIdIdx: sIndex("measurement_history_customer_id_idx").on(table.customer_id),
    changedAtIdx: sIndex("measurement_history_changed_at_idx").on(table.changed_at),
  })
);

export const stitchingOrders = sqliteTable(
  "stitching_orders",
  {
    id: sText("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    order_number: sText("order_number").notNull().unique(),
    customer_id: sText("customer_id")
      .notNull()
      .references(() => customers.id, { onDelete: "restrict" }),
    garment_type: sText("garment_type").notNull(),
    measurement_id: sText("measurement_id").references(() => customerMeasurements.id, { onDelete: "set null" }),
    status: sText("status").default("draft").notNull(),
    expected_delivery: sInteger("expected_delivery", { mode: "timestamp" }).notNull(),
    actual_delivery: sInteger("actual_delivery", { mode: "timestamp" }),
    total_amount: sReal("total_amount").notNull().default(0),
    deposit_amount: sReal("deposit_amount").notNull().default(0),
    notes: sText("notes"),
    created_by: sText("created_by").references((): any => users.id),
    created_at: sInteger("created_at", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
    updated_at: sInteger("updated_at", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
    deleted_at: sInteger("deleted_at", { mode: "timestamp" }),
  },
  (table) => ({
    orderNumberIdx: sUnique("stitching_orders_order_number_idx").on(table.order_number),
    customerIdIdx: sIndex("stitching_orders_customer_id_idx").on(table.customer_id),
    statusIdx: sIndex("stitching_orders_status_idx").on(table.status),
    expectedDeliveryIdx: sIndex("stitching_orders_expected_delivery_idx").on(table.expected_delivery),
  })
);

export const orderItems = sqliteTable(
  "order_items",
  {
    id: sText("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    order_id: sText("order_id")
      .notNull()
      .references(() => stitchingOrders.id, { onDelete: "cascade" }),
    garment_type: sText("garment_type").notNull(),
    quantity: sInteger("quantity").default(1).notNull(),
    unit_price: sReal("unit_price").notNull(),
    notes: sText("notes"),
    created_at: sInteger("created_at", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
  },
  (table) => ({
    orderIdIdx: sIndex("order_items_order_id_idx").on(table.order_id),
  })
);

export const orderStatusHistory = sqliteTable(
  "order_status_history",
  {
    id: sText("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    order_id: sText("order_id")
      .notNull()
      .references(() => stitchingOrders.id, { onDelete: "cascade" }),
    previous_status: sText("previous_status"),
    new_status: sText("new_status").notNull(),
    changed_by: sText("changed_by").references((): any => users.id),
    changed_at: sInteger("changed_at", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
    reason: sText("reason"),
  },
  (table) => ({
    orderIdIdx: sIndex("order_status_history_order_id_idx").on(table.order_id),
    changedAtIdx: sIndex("order_status_history_changed_at_idx").on(table.changed_at),
  })
);

export const deliveries = sqliteTable(
  "deliveries",
  {
    id: sText("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    order_id: sText("order_id")
      .notNull()
      .references(() => stitchingOrders.id, { onDelete: "cascade" }),
    customer_name: sText("customer_name").notNull(),
    customer_phone: sText("customer_phone").notNull(),
    delivery_address: sText("delivery_address").notNull(),
    expected_delivery: sInteger("expected_delivery", { mode: "timestamp" }).notNull(),
    actual_delivery: sInteger("actual_delivery", { mode: "timestamp" }),
    status: sText("status").default("pending").notNull(),
    notes: sText("notes"),
    created_at: sInteger("created_at", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
    updated_at: sInteger("updated_at", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
  },
  (table) => ({
    orderIdIdx: sIndex("deliveries_order_id_idx").on(table.order_id),
    statusIdx: sIndex("deliveries_status_idx").on(table.status),
    expectedDeliveryIdx: sIndex("deliveries_expected_delivery_idx").on(table.expected_delivery),
  })
);

export const payments = sqliteTable(
  "payments",
  {
    id: sText("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    order_id: sText("order_id")
      .notNull()
      .references(() => stitchingOrders.id, { onDelete: "restrict" }),
    order_number: sText("order_number").notNull(),
    customer_name: sText("customer_name").notNull(),
    customer_phone: sText("customer_phone"),
    amount: sReal("amount").notNull(),
    method: sText("method").notNull(),
    payment_type: sText("payment_type").notNull(),
    paid_at: sInteger("paid_at", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
    receipt_number: sText("receipt_number").notNull().unique(),
    transaction_reference: sText("transaction_reference"),
    notes: sText("notes"),
    is_refunded: sInteger("is_refunded", { mode: "boolean" }).default(false).notNull(),
    refunded_at: sInteger("refunded_at", { mode: "timestamp" }),
    created_at: sInteger("created_at", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
  },
  (table) => ({
    orderIdIdx: sIndex("payments_order_id_idx").on(table.order_id),
    receiptNumberIdx: sUnique("payments_receipt_number_idx").on(table.receipt_number),
    paidAtIdx: sIndex("payments_paid_at_idx").on(table.paid_at),
    methodIdx: sIndex("payments_method_idx").on(table.method),
    paymentTypeIdx: sIndex("payments_payment_type_idx").on(table.payment_type),
  })
);

export const businessSettings = sqliteTable(
  "business_settings",
  {
    id: sText("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    studio_name: sText("studio_name").notNull(),
    phone: sText("phone"),
    email: sText("email"),
    address: sText("address"),
    city: sText("city"),
    postal_code: sText("postal_code"),
    currency: sText("currency").default("INR").notNull(),
    tax_rate: sReal("tax_rate").default(0).notNull(),
    updated_by: sText("updated_by").references((): any => users.id),
    updated_at: sInteger("updated_at", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
  }
);

export const customerCommunicationPreferences = sqliteTable(
  "customer_communication_preferences",
  {
    id: sText("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    customer_id: sText("customer_id")
      .notNull()
      .unique()
      .references(() => customers.id, { onDelete: "cascade" }),
    whatsapp_opt_in: sInteger("whatsapp_opt_in", { mode: "boolean" }).default(false).notNull(),
    whatsapp_opt_in_at: sInteger("whatsapp_opt_in_at", { mode: "timestamp" }),
    whatsapp_opt_out_at: sInteger("whatsapp_opt_out_at", { mode: "timestamp" }),
    order_confirmation: sInteger("order_confirmation", { mode: "boolean" }).default(true).notNull(),
    order_progress_updates: sInteger("order_progress_updates", { mode: "boolean" }).default(true).notNull(),
    delivery_reminders: sInteger("delivery_reminders", { mode: "boolean" }).default(true).notNull(),
    payment_notifications: sInteger("payment_notifications", { mode: "boolean" }).default(true).notNull(),
    trial_reminders: sInteger("trial_reminders", { mode: "boolean" }).default(true).notNull(),
    preferred_language: sText("preferred_language").default("en").notNull(),
    timezone: sText("timezone").default("Asia/Kolkata").notNull(),
    created_at: sInteger("created_at", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
    updated_at: sInteger("updated_at", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
  },
  (table) => ({
    customerIdIdx: sIndex("customer_comm_prefs_customer_id_idx").on(table.customer_id),
  })
);

export const whatsappNotificationLogs = sqliteTable(
  "whatsapp_notification_logs",
  {
    id: sText("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    customer_id: sText("customer_id")
      .notNull()
      .references(() => customers.id, { onDelete: "cascade" }),
    order_id: sText("order_id").references(() => stitchingOrders.id, { onDelete: "set null" }),
    payment_id: sText("payment_id").references(() => payments.id, { onDelete: "set null" }),
    delivery_id: sText("delivery_id").references(() => deliveries.id, { onDelete: "set null" }),
    template_name: sText("template_name").notNull(),
    template_language: sText("template_language").default("en").notNull(),
    template_parameters: sText("template_parameters").notNull().default("{}"),
    whatsapp_message_id: sText("whatsapp_message_id"),
    status: sText("status", { enum: ["pending", "sent", "delivered", "read", "failed", "bounced"] })
      .default("pending")
      .notNull(),
    sent_at: sInteger("sent_at", { mode: "timestamp" }),
    delivered_at: sInteger("delivered_at", { mode: "timestamp" }),
    read_at: sInteger("read_at", { mode: "timestamp" }),
    failed_at: sInteger("failed_at", { mode: "timestamp" }),
    failure_reason: sText("failure_reason"),
    retry_count: sInteger("retry_count").default(0).notNull(),
    last_retry_at: sInteger("last_retry_at", { mode: "timestamp" }),
    created_at: sInteger("created_at", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
    updated_at: sInteger("updated_at", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
  },
  (table) => ({
    customerIdIdx: sIndex("whatsapp_logs_customer_id_idx").on(table.customer_id),
    orderIdIdx: sIndex("whatsapp_logs_order_id_idx").on(table.order_id),
    whatsappMessageIdIdx: sIndex("whatsapp_logs_whatsapp_message_id_idx").on(table.whatsapp_message_id),
    statusIdx: sIndex("whatsapp_logs_status_idx").on(table.status),
    createdAtIdx: sIndex("whatsapp_logs_created_at_idx").on(table.created_at),
  })
);

export const whatsappSettings = sqliteTable(
  "whatsapp_settings",
  {
    id: sText("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    enabled: sInteger("enabled", { mode: "boolean" }).default(false).notNull(),
    phone_number_id: sText("phone_number_id"),
    business_account_id: sText("business_account_id"),
    access_token_encrypted: sText("access_token_encrypted"),
    webhook_verify_token: sText("webhook_verify_token"),
    api_version: sText("api_version").default("v18.0").notNull(),
    base_url: sText("base_url").default("https://graph.facebook.com").notNull(),
    default_language: sText("default_language").default("en").notNull(),
    max_retries: sInteger("max_retries").default(3).notNull(),
    retry_delay_ms: sInteger("retry_delay_ms").default(5000).notNull(),
    updated_by: sText("updated_by").references((): any => users.id),
    updated_at: sInteger("updated_at", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
  }
);

export const orderTrackingAccess = sqliteTable(
  "order_tracking_access",
  {
    id: sText("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    order_id: sText("order_id")
      .notNull()
      .references(() => stitchingOrders.id, { onDelete: "cascade" }),
    customer_id: sText("customer_id")
      .notNull()
      .references(() => customers.id, { onDelete: "cascade" }),
    token: sText("token").notNull().unique(),
    expires_at: sInteger("expires_at", { mode: "timestamp" }).notNull(),
    revoked_at: sInteger("revoked_at", { mode: "timestamp" }),
    access_count: sInteger("access_count").default(0).notNull(),
    last_accessed_at: sInteger("last_accessed_at", { mode: "timestamp" }),
    ip: sText("ip"),
    user_agent: sText("user_agent"),
    created_at: sInteger("created_at", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
    updated_at: sInteger("updated_at", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
  },
  (table) => ({
    tokenIdx: sUnique("order_tracking_access_token_idx").on(table.token),
    orderIdIdx: sIndex("order_tracking_access_order_id_idx").on(table.order_id),
    customerIdIdx: sIndex("order_tracking_access_customer_id_idx").on(table.customer_id),
    expiresAtIdx: sIndex("order_tracking_access_expires_at_idx").on(table.expires_at),
  })
);

export const orderTrackingAccessLog = sqliteTable(
  "order_tracking_access_log",
  {
    id: sText("id")
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    tracking_access_id: sText("tracking_access_id")
      .notNull()
      .references(() => orderTrackingAccess.id, { onDelete: "cascade" }),
    order_id: sText("order_id")
      .notNull()
      .references(() => stitchingOrders.id, { onDelete: "cascade" }),
    customer_id: sText("customer_id")
      .notNull()
      .references(() => customers.id, { onDelete: "cascade" }),
    accessed_at: sInteger("accessed_at", { mode: "timestamp" }).$defaultFn(() => new Date()).notNull(),
    ip: sText("ip"),
    user_agent: sText("user_agent"),
    success: sInteger("success", { mode: "boolean" }).default(true).notNull(),
  },
  (table) => ({
    trackingAccessIdIdx: sIndex("order_tracking_access_log_access_id_idx").on(table.tracking_access_id),
    orderIdIdx: sIndex("order_tracking_access_log_order_id_idx").on(table.order_id),
    accessedAtIdx: sIndex("order_tracking_access_log_accessed_at_idx").on(table.accessed_at),
  })
);

// Zod schemas for validation
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  created_at: true,
  updated_at: true,
  deleted_at: true,
});

export const insertCustomerSchema = createInsertSchema(customers).omit({
  id: true,
  created_at: true,
  updated_at: true,
  deleted_at: true,
  created_by: true,
});

export const insertMeasurementSchema = createInsertSchema(customerMeasurements).omit({
  id: true,
  recorded_at: true,
  updated_at: true,
  deleted_at: true,
});

export const insertOrderSchema = createInsertSchema(stitchingOrders).omit({
  id: true,
  order_number: true,
  created_at: true,
  updated_at: true,
  deleted_at: true,
  created_by: true,
});

export const insertPaymentSchema = createInsertSchema(payments).omit({
  id: true,
  receipt_number: true,
  created_at: true,
  is_refunded: true,
  refunded_at: true,
});

export const insertDeliverySchema = createInsertSchema(deliveries).omit({
  id: true,
  created_at: true,
  updated_at: true,
});

export const insertGarmentCategorySchema = createInsertSchema(garmentCategories).omit({
  id: true,
  created_at: true,
  updated_at: true,
});

export const insertBusinessSettingsSchema = createInsertSchema(businessSettings).omit({
  id: true,
  updated_at: true,
  updated_by: true,
});

export const insertCustomerCommunicationPreferencesSchema = createInsertSchema(customerCommunicationPreferences).omit({
  id: true,
  created_at: true,
  updated_at: true,
  whatsapp_opt_in_at: true,
  whatsapp_opt_out_at: true,
});

export const insertWhatsappNotificationLogSchema = createInsertSchema(whatsappNotificationLogs).omit({
  id: true,
  created_at: true,
  updated_at: true,
  sent_at: true,
  delivered_at: true,
  read_at: true,
  failed_at: true,
  last_retry_at: true,
});

export const insertWhatsappSettingsSchema = createInsertSchema(whatsappSettings).omit({
  id: true,
  updated_at: true,
  updated_by: true,
  access_token_encrypted: true,
});

export const insertOrderTrackingAccessSchema = createInsertSchema(orderTrackingAccess).omit({
  id: true,
  token: true,
  access_count: true,
  last_accessed_at: true,
  ip: true,
  user_agent: true,
  created_at: true,
  updated_at: true,
});

export const insertOrderTrackingAccessLogSchema = createInsertSchema(orderTrackingAccessLog).omit({
  id: true,
  accessed_at: true,
});

// Type exports
export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type Customer = typeof customers.$inferSelect;
export type NewCustomer = typeof customers.$inferInsert;
export type CustomerMeasurement = typeof customerMeasurements.$inferSelect;
export type NewCustomerMeasurement = typeof customerMeasurements.$inferInsert;
export type MeasurementHistory = typeof measurementHistory.$inferSelect;
export type StitchingOrder = typeof stitchingOrders.$inferSelect;
export type NewStitchingOrder = typeof stitchingOrders.$inferInsert;
export type OrderItem = typeof orderItems.$inferSelect;
export type OrderStatusHistory = typeof orderStatusHistory.$inferSelect;
export type Delivery = typeof deliveries.$inferSelect;
export type NewDelivery = typeof deliveries.$inferInsert;
export type Payment = typeof payments.$inferSelect;
export type NewPayment = typeof payments.$inferInsert;
export type BusinessSetting = typeof businessSettings.$inferSelect;
export type GarmentCategory = typeof garmentCategories.$inferSelect;
export type NewGarmentCategory = typeof garmentCategories.$inferInsert;
export type CustomerCommunicationPreferences = typeof customerCommunicationPreferences.$inferSelect;
export type NewCustomerCommunicationPreferences = typeof customerCommunicationPreferences.$inferInsert;
export type WhatsappNotificationLog = typeof whatsappNotificationLogs.$inferSelect;
export type NewWhatsappNotificationLog = typeof whatsappNotificationLogs.$inferInsert;
export type WhatsappSettings = typeof whatsappSettings.$inferSelect;
export type NewWhatsappSettings = typeof whatsappSettings.$inferInsert;
export type OrderTrackingAccess = typeof orderTrackingAccess.$inferSelect;
export type NewOrderTrackingAccess = typeof orderTrackingAccess.$inferInsert;
export type OrderTrackingAccessLog = typeof orderTrackingAccessLog.$inferSelect;
export type NewOrderTrackingAccessLog = typeof orderTrackingAccessLog.$inferInsert;
