# Database Schema — Imran Studio Tailoring Management System

**Phase:** 17 — Final Production Architecture (Planning & Documentation Only)  
**Status:** Schema design document. No database created or modified in this phase.  
**Scope:** Relational database design replacing the existing `localStorage` persistence layer.

---

## 1. Schema Design Principles

| Principle | Application |
|---|---|
| Normalization | 3NF — eliminate redundancy, ensure referential integrity |
| Referential integrity | Foreign keys with `ON DELETE CASCADE` / `ON DELETE RESTRICT` as appropriate |
| Auditability | `createdAt`, `updatedAt`, `deletedAt` (soft delete) on all tables |
| Extensibility | JSONB columns for flexible/custom fields (e.g., custom measurements) |
| Indexing | Strategic indexes on query-heavy columns (foreign keys, dates, status) |
| Soft deletes | `deletedAt` timestamp instead of hard deletes for historical traceability |

### Confirmed vs Proposed Tables

| Table | Status | Basis |
|---|---|---|
| `users` | Proposed | No auth exists currently; required for multi-user production |
| `roles` | Proposed | Required for RBAC; no roles exist currently |
| `user_roles` | Proposed | Join table for many-to-many user-role assignment |
| `customers` | Confirmed | Exists in `localStorage` as `imran-studio-customers` |
| `customer_measurements` | Confirmed | Exists as `imran-studio-measurements` |
| `measurement_history` | Proposed | Existing app versions records but no dedicated history table |
| `garment_categories` | Proposed | Exists as constants; should be a managed table |
| `stitching_orders` | Confirmed | Exists as `imran-studio-orders` |
| `order_items` | Proposed | Existing `OrderItem` type defined but not persisted separately |
| `tailor_assignments` | Proposed | No tailor concept exists currently |
| `order_status_history` | Proposed | Existing app tracks current status only |
| `deliveries` | Confirmed | Exists as `imran-studio-deliveries` |
| `payments` | Confirmed | Exists as `imran-studio-payments` |
| `expenses` | Proposed (pending client approval) | Not in existing app; Phase 16 listed as "only if approved" |
| `notifications` | Confirmed | Exists as `imran-studio-notifications` |
| `business_settings` | Confirmed | Exists as `imran-studio-business-profile` |
| `audit_logs` | Proposed | No audit logging exists currently |

---

## 2. Entity Relationship Diagram (Mermaid)

```mermaid
erDiagram
    users ||--o{ user_roles : "has"
    roles ||--o{ user_roles : "assigned to"
    users ||--o{ customers : "creates / manages"
    users ||--o{ tailor_assignments : "assigned as tailor"
    users ||--o{ order_status_history : "makes status changes"
    users ||--o{ audit_logs : "performs actions"
    garment_categories ||--o{ customer_measurements : "categorizes"
    garment_categories ||--o{ stitching_orders : "categorizes"
    customers ||--o{ customer_measurements : "has"
    customers ||--o{ stitching_orders : "places"
    customers ||--o{ deliveries : "receives"
    customers ||--o{ payments : "makes"
    stitching_orders ||--o{ order_items : "contains"
    stitching_orders ||--o{ order_status_history : "transitions through"
    stitching_orders ||--o{ deliveries : "has"
    stitching_orders ||--o{ payments : "receives"
    stitching_orders ||--o{ tailor_assignments : "assigned to"
    customer_measurements ||--o{ measurement_history : "versioned as"
    stitching_orders ||--o{ customer_measurements : "references"
```

---

## 3. Table Definitions

### 3.1 `roles` — Proposed

Defines system roles for RBAC.

| Column | Type | Nullable | Default | Description |
|---|---|---|---|---|
| `id` | UUID | NO | `gen_random_uuid()` | Primary key |
| `name` | VARCHAR(50) | NO | | Role name (e.g., `admin`, `tailor`, `receptionist`, `owner`) |
| `description` | TEXT | YES | | Human-readable description |
| `permissions` | JSONB | NO | `'[]'` | Array of permission strings |
| `is_system` | BOOLEAN | NO | `false` | System roles cannot be deleted |
| `created_at` | TIMESTAMPTZ | NO | `now()` | Record creation timestamp |
| `updated_at` | TIMESTAMPTZ | NO | `now()` | Last update timestamp |
| `deleted_at` | TIMESTAMPTZ | YES | | Soft delete timestamp |

**Indexes:** `UNIQUE(name)`, `idx_roles_deleted_at(deleted_at)`  
**Relationships:** One-to-many to `user_roles`

---

### 3.2 `users` — Proposed

System users who can log in and use the application.

| Column | Type | Nullable | Default | Description |
|---|---|---|---|---|
| `id` | UUID | NO | `gen_random_uuid()` | Primary key |
| `email` | VARCHAR(255) | NO | | Unique login email |
| `password_hash` | VARCHAR(255) | NO | | bcrypt/argon2 hashed password |
| `full_name` | VARCHAR(100) | NO | | Display name |
| `phone` | VARCHAR(20) | YES | | Contact phone |
| `avatar_url` | VARCHAR(500) | YES | | Profile image URL (object storage) |
| `is_active` | BOOLEAN | NO | `true` | Account active status |
| `email_verified` | BOOLEAN | NO | `false` | Email verification status |
| `last_login_at` | TIMESTAMPTZ | YES | | Last successful login |
| `created_at` | TIMESTAMPTZ | NO | `now()` | Record creation |
| `updated_at` | TIMESTAMPTZ | NO | `now()` | Last update |
| `deleted_at` | TIMESTAMPTZ | YES | | Soft delete |

**Indexes:** `UNIQUE(email)`, `idx_users_is_active(is_active)`, `idx_users_deleted_at(deleted_at)`  
**Relationships:** Many-to-many to `roles` via `user_roles`; one-to-many to `customers` (created_by), `tailor_assignments`, `order_status_history`, `audit_logs`

---

### 3.3 `user_roles` — Proposed

Join table for user-role assignment.

| Column | Type | Nullable | Default | Description |
|---|---|---|---|---|
| `id` | UUID | NO | `gen_random_uuid()` | Primary key |
| `user_id` | UUID | NO | | FK → `users.id` |
| `role_id` | UUID | NO | | FK → `roles.id` |
| `assigned_by` | UUID | YES | | FK → `users.id` (who assigned) |
| `assigned_at` | TIMESTAMPTZ | NO | `now()` | Assignment timestamp |
| `created_at` | TIMESTAMPTZ | NO | `now()` | Record creation |

**Indexes:** `UNIQUE(user_id, role_id)`, `idx_user_roles_user_id(user_id)`, `idx_user_roles_role_id(role_id)`  
**FK:** `user_id` → `users.id` (CASCADE), `role_id` → `roles.id` (CASCADE), `assigned_by` → `users.id` (SET NULL)

---

### 3.4 `customers` — Confirmed (adapted)

Customer records matching existing `Customer` type.

| Column | Type | Nullable | Default | Description |
|---|---|---|---|---|
| `id` | UUID | NO | `gen_random_uuid()` | Primary key |
| `full_name` | VARCHAR(100) | NO | | Customer full name |
| `phone` | VARCHAR(20) | NO | | Contact phone |
| `email` | VARCHAR(255) | YES | | Contact email |
| `address` | TEXT | YES | | Street address |
| `city` | VARCHAR(100) | YES | | City |
| `postal_code` | VARCHAR(20) | YES | | Postal code |
| `notes` | TEXT | YES | | General notes |
| `is_active` | BOOLEAN | NO | `true` | Active/inactive status |
| `created_by` | UUID | YES | | FK → `users.id` |
| `created_at` | TIMESTAMPTZ | NO | `now()` | Record creation |
| `updated_at` | TIMESTAMPTZ | NO | `now()` | Last update |
| `deleted_at` | TIMESTAMPTZ | YES | | Soft delete |

**Indexes:** `idx_customers_phone(phone)`, `idx_customers_is_active(is_active)`, `idx_customers_created_by(created_by)`, `idx_customers_deleted_at(deleted_at)`, `idx_customers_full_name(full_name)`  
**FK:** `created_by` → `users.id` (SET NULL)  
**Relationships:** One-to-many to `customer_measurements`, `stitching_orders`, `deliveries`, `payments`

---

### 3.5 `customer_measurements` — Confirmed (adapted)

Measurement records matching existing `Measurement` type.

| Column | Type | Nullable | Default | Description |
|---|---|---|---|---|
| `id` | UUID | NO | `gen_random_uuid()` | Primary key |
| `customer_id` | UUID | NO | | FK → `customers.id` |
| `garment_type` | VARCHAR(50) | NO | | Category (Shirt, Trouser, Suit, etc.) |
| `unit` | VARCHAR(10) | NO | `'cm'` | `cm` or `inches` |
| `chest` | DECIMAL(6,2) | YES | | Upper body |
| `shoulder` | DECIMAL(6,2) | YES | | Upper body |
| `sleeve_length` | DECIMAL(6,2) | YES | | Upper body |
| `shirt_length` | DECIMAL(6,2) | YES | | Upper body |
| `neck` | DECIMAL(6,2) | YES | | Upper body |
| `waist` | DECIMAL(6,2) | YES | | Upper + Lower body |
| `cuff` | DECIMAL(6,2) | YES | | Upper body |
| `armhole` | DECIMAL(6,2) | YES | | Upper body |
| `hip` | DECIMAL(6,2) | YES | | Lower body |
| `thigh` | DECIMAL(6,2) | YES | | Lower body |
| `knee` | DECIMAL(6,2) | YES | | Lower body |
| `bottom` | DECIMAL(6,2) | YES | | Lower body |
| `inseam` | DECIMAL(6,2) | YES | | Lower body |
| `outseam` | DECIMAL(6,2) | YES | | Lower body |
| `rise` | DECIMAL(6,2) | YES | | Lower body |
| `jacket_length` | DECIMAL(6,2) | YES | | Suit/Blazer |
| `custom_fields` | JSONB | YES | `'{}'` | Arbitrary named measurements |
| `notes` | TEXT | YES | | General notes |
| `tailor_notes` | TEXT | YES | | Tailor-specific notes |
| `fitting_preferences` | TEXT | YES | | Customer fitting preferences |
| `recorded_at` | TIMESTAMPTZ | NO | `now()` | When measured |
| `updated_at` | TIMESTAMPTZ | NO | `now()` | Last update |
| `deleted_at` | TIMESTAMPTZ | YES | | Soft delete |

**Indexes:** `idx_customer_measurements_customer_id(customer_id)`, `idx_customer_measurements_garment_type(garment_type)`, `idx_customer_measurements_recorded_at(recorded_at)`, `idx_customer_measurements_deleted_at(deleted_at)`  
**FK:** `customer_id` → `customers.id` (CASCADE)  
**Relationships:** One-to-many to `measurement_history`; many-to-one to `garment_categories` (via garment_type); one-to-many referenced by `stitching_orders.measurement_id`

---

### 3.6 `measurement_history` — Proposed

Versioned history of measurement changes (existing app overwrites records).

| Column | Type | Nullable | Default | Description |
|---|---|---|---|---|
| `id` | UUID | NO | `gen_random_uuid()` | Primary key |
| `measurement_id` | UUID | NO | | FK → `customer_measurements.id` |
| `customer_id` | UUID | NO | | FK → `customers.id` (denormalized for queries) |
| `snapshot` | JSONB | NO | | Full measurement snapshot at point in time |
| `changed_by` | UUID | YES | | FK → `users.id` |
| `changed_at` | TIMESTAMPTZ | NO | `now()` | Change timestamp |
| `change_reason` | VARCHAR(200) | YES | | Why the measurement was updated |

**Indexes:** `idx_measurement_history_measurement_id(measurement_id)`, `idx_measurement_history_customer_id(customer_id)`, `idx_measurement_history_changed_at(changed_at)`  
**FK:** `measurement_id` → `customer_measurements.id` (CASCADE), `customer_id` → `customers.id` (CASCADE), `changed_by` → `users.id` (SET NULL)

---

### 3.7 `garment_categories` — Proposed

Managed garment category list (existing app uses constants).

| Column | Type | Nullable | Default | Description |
|---|---|---|---|---|
| `id` | UUID | NO | `gen_random_uuid()` | Primary key |
| `name` | VARCHAR(50) | NO | | Category name (e.g., Shirt, Trouser, Suit) |
| `description` | TEXT | YES | | Description |
| `is_active` | BOOLEAN | NO | `true` | Active status |
| `sort_order` | INTEGER | NO | `0` | Display sort order |
| `created_at` | TIMESTAMPTZ | NO | `now()` | Record creation |
| `updated_at` | TIMESTAMPTZ | NO | `now()` | Last update |

**Indexes:** `UNIQUE(name)`, `idx_garment_categories_is_active(is_active)`  
**Relationships:** Referenced by `customer_measurements.garment_type` and `stitching_orders.garment_type`

---

### 3.8 `stitching_orders` — Confirmed (adapted)

Order records matching existing `Order` type.

| Column | Type | Nullable | Default | Description |
|---|---|---|---|---|
| `id` | UUID | NO | `gen_random_uuid()` | Primary key |
| `order_number` | VARCHAR(50) | NO | | Unique order number (e.g., IMR-2026-1001) |
| `customer_id` | UUID | NO | | FK → `customers.id` |
| `garment_type` | VARCHAR(50) | NO | | Type of garment |
| `measurement_id` | UUID | YES | | FK → `customer_measurements.id` |
| `status` | VARCHAR(20) | NO | `'draft'` | draft, confirmed, in_progress, ready, delivered, cancelled |
| `expected_delivery` | DATE | NO | | Expected delivery date |
| `actual_delivery` | DATE | YES | | Actual delivery date |
| `total_amount` | DECIMAL(12,2) | NO | | Total order value |
| `deposit_amount` | DECIMAL(12,2) | NO | `0.00` | Advance/deposit taken at creation |
| `notes` | TEXT | YES | | Order notes |
| `created_by` | UUID | YES | | FK → `users.id` |
| `created_at` | TIMESTAMPTZ | NO | `now()` | Record creation |
| `updated_at` | TIMESTAMPTZ | NO | `now()` | Last update |
| `deleted_at` | TIMESTAMPTZ | YES | | Soft delete |

**Derived (computed via view or application):** `total_paid`, `outstanding`, `payment_status`  
**Indexes:** `UNIQUE(order_number)`, `idx_stitching_orders_customer_id(customer_id)`, `idx_stitching_orders_status(status)`, `idx_stitching_orders_expected_delivery(expected_delivery)`, `idx_stitching_orders_created_by(created_by)`, `idx_stitching_orders_deleted_at(deleted_at)`  
**FK:** `customer_id` → `customers.id` (RESTRICT), `measurement_id` → `customer_measurements.id` (SET NULL), `created_by` → `users.id` (SET NULL)  
**Relationships:** One-to-many to `order_items`, `order_status_history`, `deliveries`, `payments`, `tailor_assignments`

---

### 3.9 `order_items` — Proposed

Line items within an order (existing `OrderItem` type not persisted).

| Column | Type | Nullable | Default | Description |
|---|---|---|---|---|
| `id` | UUID | NO | `gen_random_uuid()` | Primary key |
| `order_id` | UUID | NO | | FK → `stitching_orders.id` |
| `garment_type` | VARCHAR(50) | NO | | Garment type for this item |
| `quantity` | INTEGER | NO | `1` | Quantity |
| `unit_price` | DECIMAL(10,2) | NO | | Price per unit |
| `notes` | TEXT | YES | | Item-specific notes |
| `created_at` | TIMESTAMPTZ | NO | `now()` | Record creation |

**Indexes:** `idx_order_items_order_id(order_id)`  
**FK:** `order_id` → `stitching_orders.id` (CASCADE)

---

### 3.10 `tailor_assignments` — Proposed

Assignment of tailors to orders (new concept for production).

| Column | Type | Nullable | Default | Description |
|---|---|---|---|---|
| `id` | UUID | NO | `gen_random_uuid()` | Primary key |
| `order_id` | UUID | NO | | FK → `stitching_orders.id` |
| `tailor_id` | UUID | NO | | FK → `users.id` (tailor) |
| `assigned_at` | TIMESTAMPTZ | NO | `now()` | Assignment timestamp |
| `assigned_by` | UUID | YES | | FK → `users.id` (who assigned) |
| `completed_at` | TIMESTAMPTZ | YES | | When tailor completed work |
| `notes` | TEXT | YES | | Assignment notes |

**Indexes:** `idx_tailor_assignments_order_id(order_id)`, `idx_tailor_assignments_tailor_id(tailor_id)`  
**FK:** `order_id` → `stitching_orders.id` (CASCADE), `tailor_id` → `users.id` (RESTRICT), `assigned_by` → `users.id` (SET NULL)

---

### 3.11 `order_status_history` — Proposed

Audit trail of order status transitions.

| Column | Type | Nullable | Default | Description |
|---|---|---|---|---|
| `id` | UUID | NO | `gen_random_uuid()` | Primary key |
| `order_id` | UUID | NO | | FK → `stitching_orders.id` |
| `previous_status` | VARCHAR(20) | YES | | Status before change |
| `new_status` | VARCHAR(20) | NO | | Status after change |
| `changed_by` | UUID | YES | | FK → `users.id` |
| `changed_at` | TIMESTAMPTZ | NO | `now()` | Change timestamp |
| `reason` | TEXT | YES | | Reason for status change |

**Indexes:** `idx_order_status_history_order_id(order_id)`, `idx_order_status_history_changed_at(changed_at)`  
**FK:** `order_id` → `stitching_orders.id` (CASCADE), `changed_by` → `users.id` (SET NULL)

---

### 3.12 `deliveries` — Confirmed (adapted)

Delivery records matching existing `Delivery` type.

| Column | Type | Nullable | Default | Description |
|---|---|---|---|---|
| `id` | UUID | NO | `gen_random_uuid()` | Primary key |
| `order_id` | UUID | NO | | FK → `stitching_orders.id` |
| `customer_name` | VARCHAR(100) | NO | | Denormalized for display |
| `customer_phone` | VARCHAR(20) | NO | | Denormalized for contact |
| `delivery_address` | TEXT | NO | | Delivery address |
| `expected_delivery` | DATE | NO | | Expected delivery date |
| `actual_delivery` | DATE | YES | | Actual delivery date |
| `status` | VARCHAR(20) | NO | `'pending'` | pending, out_for_delivery, delivered, overdue |
| `notes` | TEXT | YES | | Delivery notes |
| `created_at` | TIMESTAMPTZ | NO | `now()` | Record creation |
| `updated_at` | TIMESTAMPTZ | NO | `now()` | Last update |

**Indexes:** `idx_deliveries_order_id(order_id)`, `idx_deliveries_status(status)`, `idx_deliveries_expected_delivery(expected_delivery)`, `idx_deliveries_actual_delivery(actual_delivery)`  
**FK:** `order_id` → `stitching_orders.id` (CASCADE)

---

### 3.13 `payments` — Confirmed (adapted)

Payment records matching existing `Payment` type.

| Column | Type | Nullable | Default | Description |
|---|---|---|---|---|
| `id` | UUID | NO | `gen_random_uuid()` | Primary key |
| `order_id` | UUID | NO | | FK → `stitching_orders.id` |
| `order_number` | VARCHAR(50) | NO | | Denormalized for display |
| `customer_name` | VARCHAR(100) | NO | | Denormalized for display |
| `customer_phone` | VARCHAR(20) | YES | | Denormalized for contact |
| `amount` | DECIMAL(12,2) | NO | | Payment amount |
| `method` | VARCHAR(20) | NO | | cash, upi, card, bank, online |
| `payment_type` | VARCHAR(20) | NO | | advance, partial, final, refund |
| `paid_at` | TIMESTAMPTZ | NO | `now()` | Payment timestamp |
| `receipt_number` | VARCHAR(50) | NO | | Unique receipt number |
| `transaction_reference` | VARCHAR(100) | YES | | External transaction ref |
| `notes` | TEXT | YES | | Payment notes |
| `is_refunded` | BOOLEAN | NO | `false` | Refund flag |
| `refunded_at` | TIMESTAMPTZ | YES | | Refund timestamp |
| `created_at` | TIMESTAMPTZ | NO | `now()` | Record creation |

**Indexes:** `idx_payments_order_id(order_id)`, `idx_payments_receipt_number(receipt_number)`, `idx_payments_paid_at(paid_at)`, `idx_payments_method(method)`, `idx_payments_payment_type(payment_type)`, `idx_payments_is_refunded(is_refunded)`  
**FK:** `order_id` → `stitching_orders.id` (RESTRICT)  
**Relationships:** Referenced by `stitching_orders` for derived `total_paid`/`outstanding`

---

### 3.14 `expenses` — Proposed (PENDING CLIENT APPROVAL)

Expense tracking. **Not in existing application.** Only create if client approves in Phase 16 review.

| Column | Type | Nullable | Default | Description |
|---|---|---|---|---|
| `id` | UUID | NO | `gen_random_uuid()` | Primary key |
| `category` | VARCHAR(50) | NO | | Expense category (fabric, thread, utilities, rent, etc.) |
| `description` | TEXT | NO | | Expense description |
| `amount` | DECIMAL(12,2) | NO | | Expense amount |
| `expense_date` | DATE | NO | | Date of expense |
| `receipt_url` | VARCHAR(500) | YES | | Receipt image URL (object storage) |
| `recorded_by` | UUID | YES | | FK → `users.id` |
| `created_at` | TIMESTAMPTZ | NO | `now()` | Record creation |

**Indexes:** `idx_expenses_category(category)`, `idx_expenses_expense_date(expense_date)`, `idx_expenses_recorded_by(recorded_by)`  
**FK:** `recorded_by` → `users.id` (SET NULL)  
**Status:** PENDING — requires client approval

---

### 3.15 `notifications` — Confirmed (adapted)

Notification records matching existing `Notification` type.

| Column | Type | Nullable | Default | Description |
|---|---|---|---|---|
| `id` | UUID | NO | `gen_random_uuid()` | Primary key |
| `user_id` | UUID | YES | | FK → `users.id` (recipient; null = all users) |
| `type` | VARCHAR(50) | NO | | Notification type |
| `title` | VARCHAR(200) | NO | | Notification title |
| `message` | TEXT | NO | | Notification message |
| `priority` | VARCHAR(20) | NO | `'medium'` | low, medium, high, urgent |
| `is_read` | BOOLEAN | NO | `false` | Read status |
| `read_at` | TIMESTAMPTZ | YES | | Read timestamp |
| `related_customer_id` | UUID | YES | | FK → `customers.id` |
| `related_order_id` | UUID | YES | | FK → `stitching_orders.id` |
| `related_payment_id` | UUID | YES | | FK → `payments.id` |
| `created_at` | TIMESTAMPTZ | NO | `now()` | Record creation |

**Indexes:** `idx_notifications_user_id(user_id)`, `idx_notifications_is_read(is_read)`, `idx_notifications_created_at(created_at)`, `idx_notifications_type(type)`  
**FK:** `user_id` → `users.id` (CASCADE), `related_customer_id` → `customers.id` (SET NULL), `related_order_id` → `stitching_orders.id` (SET NULL), `related_payment_id` → `payments.id` (SET NULL)

---

### 3.16 `business_settings` — Confirmed (adapted)

Business profile settings matching existing localStorage key.

| Column | Type | Nullable | Default | Description |
|---|---|---|---|---|
| `id` | UUID | NO | `gen_random_uuid()` | Primary key |
| `studio_name` | VARCHAR(100) | NO | | Studio name (used on receipts) |
| `phone` | VARCHAR(20) | YES | | Studio phone |
| `email` | VARCHAR(255) | YES | | Studio email |
| `address` | TEXT | YES | | Studio address |
| `city` | VARCHAR(100) | YES | | Studio city |
| `postal_code` | VARCHAR(20) | YES | | Studio postal code |
| `currency` | VARCHAR(10) | NO | `'INR'` | Display currency |
| `tax_rate` | DECIMAL(5,2) | NO | `0.00` | Default tax rate |
| `updated_by` | UUID | YES | | FK → `users.id` |
| `updated_at` | TIMESTAMPTZ | NO | `now()` | Last update |

**Indexes:** `PRIMARY KEY (id)` (singleton table — enforce single row via application logic)  
**FK:** `updated_by` → `users.id` (SET NULL)

---

### 3.17 `audit_logs` — Proposed

Audit trail for all data changes.

| Column | Type | Nullable | Default | Description |
|---|---|---|---|---|
| `id` | UUID | NO | `gen_random_uuid()` | Primary key |
| `user_id` | UUID | YES | | FK → `users.id` (who performed action) |
| `action` | VARCHAR(50) | NO | | CREATE, UPDATE, DELETE, LOGIN, LOGOUT |
| `entity_type` | VARCHAR(50) | NO | | Type of entity (order, customer, payment, etc.) |
| `entity_id` | UUID | YES | | ID of affected entity |
| `old_values` | JSONB | YES | | Previous values (for UPDATE/DELETE) |
| `new_values` | JSONB | YES | | New values (for CREATE/UPDATE) |
| `ip_address` | VARCHAR(45) | YES | | Client IP address |
| `user_agent` | TEXT | YES | | Client user agent |
| `created_at` | TIMESTAMPTZ | NO | `now()` | Action timestamp |

**Indexes:** `idx_audit_logs_user_id(user_id)`, `idx_audit_logs_entity_type_id(entity_type, entity_id)`, `idx_audit_logs_created_at(created_at)`, `idx_audit_logs_action(action)`  
**FK:** `user_id` → `users.id` (SET NULL)

---

## 4. Indexing Strategy

| Table | Index | Type | Reason |
|---|---|---|---|
| `users` | `email` | UNIQUE | Login lookup |
| `users` | `is_active` | B-tree | Active user queries |
| `user_roles` | `(user_id, role_id)` | UNIQUE | Prevent duplicate assignments |
| `customers` | `phone` | B-tree | Search by phone |
| `customers` | `is_active` | B-tree | Filter active customers |
| `customer_measurements` | `customer_id` | B-tree | Fetch measurements by customer |
| `customer_measurements` | `recorded_at` | B-tree | Date-range queries |
| `stitching_orders` | `order_number` | UNIQUE | Order lookup by number |
| `stitching_orders` | `customer_id` | B-tree | Customer's orders |
| `stitching_orders` | `status` | B-tree | Filter by order status |
| `stitching_orders` | `expected_delivery` | B-tree | Delivery scheduling queries |
| `payments` | `order_id` | B-tree | Order's payments |
| `payments` | `receipt_number` | UNIQUE | Receipt lookup |
| `payments` | `paid_at` | B-tree | Payment date-range reports |
| `deliveries` | `order_id` | B-tree | Order's delivery |
| `deliveries` | `status` | B-tree | Filter by delivery status |
| `notifications` | `user_id` | B-tree | User's notifications |
| `notifications` | `is_read` | B-tree | Unread count |
| `audit_logs` | `created_at` | B-tree | Time-range audit queries |
| `audit_logs` | `(entity_type, entity_id)` | B-tree | Entity history |

---

## 5. Data Types Reference

| Logical Type | SQL Type | Notes |
|---|---|---|
| Primary key | `UUID` | `gen_random_uuid()` via `pgcrypto` |
| String (short) | `VARCHAR(n)` | Names, codes, statuses |
| String (long) | `TEXT` | Addresses, notes, descriptions |
| Email | `VARCHAR(255)` | Email addresses |
| Phone | `VARCHAR(20)` | Phone numbers |
| Decimal (money) | `DECIMAL(12,2)` | Monetary values |
| Decimal (measurement) | `DECIMAL(6,2)` | Body measurements |
| Integer | `INTEGER` | Quantities, sort orders |
| Boolean | `BOOLEAN` | Flags |
| Date | `DATE` | Delivery dates |
| Timestamp | `TIMESTAMPTZ` | All timestamps (timezone-aware) |
| JSON | `JSONB` | Custom fields, audit values, permissions |

---

## 6. Migration Notes from localStorage

| localStorage Key | Target Table(s) | Notes |
|---|---|---|
| `imran-studio-customers` | `customers` | Direct 1:1 mapping |
| `imran-studio-measurements` | `customer_measurements` | Direct mapping + `measurement_history` |
| `imran-studio-orders` | `stitching_orders` | Direct mapping; `total_paid`/`outstanding` become derived |
| `imran-studio-payments` | `payments` | Direct mapping |
| `imran-studio-deliveries` | `deliveries` | Direct mapping |
| `imran-studio-notifications` | `notifications` | Add `user_id` column |
| `imran-studio-business-profile` | `business_settings` | Direct mapping |
| `imran-studio-demo-meta` | — | Not migrated (demo metadata only) |
| `imran-studio-notification-preferences` | — | Merged into `notifications` or user preferences |

**Migration approach:** One-time seed script to import existing `localStorage` data into PostgreSQL on first production deployment. Demo data seeded separately.