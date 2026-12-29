# Business Workflow Architecture — Imran Studio Tailoring Management System

**Phase:** 17 — Final Production Architecture (Planning & Documentation Only)  
**Status:** Workflow design document. No workflow changes implemented in this phase.  
**Scope:** Complete end-to-end business workflow from customer registration to order completion, supporting historical records and accurate order tracking.

---

## 1. Current Workflow (Existing Application)

The existing application implements the following workflow entirely in the browser:

```
Customer Registration → Measurement Collection → Stitching Order Creation → 
Stitching Progress Tracking → Delivery Scheduling → Payment Collection → 
Order Completion
```

Each step maps to existing routes:
- Customer Registration → `/customers` (create) + `/customers/[id]` (profile)
- Measurement Collection → `/measurements` (create) + `/measurements/[id]` (print sheet)
- Stitching Order Creation → `/orders/new` (create with optional advance)
- Stitching Progress → `/tracking` (progress board) + `/tracking/[id]` (timeline)
- Delivery Scheduling → `/deliveries` (delivery management)
- Payment Collection → `/payments` (ledger) + order detail payment recording
- Order Completion → Order status "delivered" + delivery confirmation

**Key characteristics of current workflow:**
- All data in `localStorage` (single device, no multi-user)
- No user roles — any user can perform any action
- No audit trail — no history of who changed what
- Payment status derived from payment records (not stored redundantly)
- Delivery confirmation is the only path that marks an order as "delivered"
- Cancelled orders cannot carry a collectable balance

---

## 2. Target Workflow Architecture (Production)

The production workflow preserves all existing steps but adds:

1. **User authentication** — each action attributed to a specific user
2. **Role-based access** — different users perform different steps
3. **Status history** — every status transition recorded with actor and timestamp
4. **Measurement versioning** — changes create history records (not overwrites)
5. **Tailor assignments** — orders can be assigned to specific tailors
6. **Audit logging** — all creates/updates/deletes logged

---

## 3. Complete Workflow State Diagram (Mermaid)

```mermaid
stateDiagram-v2
    [*] --> CustomerRegistration
    
    CustomerRegistration --> MeasurementCollection : Add customer
    
    MeasurementCollection --> MeasurementCollection : Add another measurement
    MeasurementCollection --> OrderCreation : Create order
    
    OrderCreation --> OrderCreation : Add items
    OrderCreation --> PaymentAdvance : Record advance payment
    PaymentAdvance --> OrderConfirmation : Order confirmed
    
    OrderConfirmation --> TailorAssignment : Assign tailor
    TailorAssignment --> StitchingProgress : Start stitching
    
    StitchingProgress --> StitchingProgress : Update progress
    StitchingProgress --> QualityCheckTrial : Mark ready for trial
    
    QualityCheckTrial --> QualityCheckTrial : Request alterations
    QualityCheckTrial --> DeliveryScheduling : Approve for delivery
    
    DeliveryScheduling --> DeliveryScheduling : Reschedule
    DeliveryScheduling --> DeliveryExecution : Mark out for delivery
    DeliveryExecution --> DeliveryComplete : Confirm delivered
    
    DeliveryComplete --> PaymentCollection : Record final payment
    PaymentCollection --> PaymentCollection : Record partial payment
    PaymentCollection --> OrderCompletion : Mark fully paid
    
    OrderCompletion --> [*]
    
    OrderCreation --> OrderCancelled : Cancel at any point
    OrderConfirmation --> OrderCancelled : Cancel
    StitchingProgress --> OrderCancelled : Cancel
    QualityCheckTrial --> OrderCancelled : Cancel
    DeliveryScheduling --> OrderCancelled : Cancel
    
    OrderCancelled --> [*]
    
    state "Customer Registration" as CustomerRegistration
    state "Measurement Collection" as MeasurementCollection
    state "Order Creation" as OrderCreation
    state "Payment Advance" as PaymentAdvance
    state "Order Confirmation" as OrderConfirmation
    state "Tailor Assignment" as TailorAssignment
    state "Stitching Progress" as StitchingProgress
    state "Quality Check / Trial" as QualityCheckTrial
    state "Delivery Scheduling" as DeliveryScheduling
    state "Delivery Execution" as DeliveryExecution
    state "Delivery Complete" as DeliveryComplete
    state "Payment Collection" as PaymentCollection
    state "Order Completion" as OrderCompletion
    state "Order Cancelled" as OrderCancelled
```

---

## 4. Step-by-Step Workflow Details

### Step 1: Customer Registration

| Aspect | Detail |
|---|---|
| **Actor** | Receptionist, Admin, Owner |
| **Screen** | `/customers` → Add Customer dialog |
| **Actions** | Enter full name, phone, email, address, city, postal code, notes |
| **Validation** | Full name ≥ 2 chars, phone 10–15 chars, duplicate phone rejected |
| **System response** | Customer record created with `createdAt`, `updatedAt` |
| **Audit log** | `CREATE` on `customers` entity, attributed to current user |
| **Historical record** | Customer record retained even if deactivated (soft delete) |
| **Next step** | Measurement Collection or Order Creation |

### Step 2: Measurement Collection

| Aspect | Detail |
|---|---|
| **Actor** | Tailor, Receptionist, Owner |
| **Screen** | `/measurements` → Add Measurement dialog |
| **Actions** | Select customer, garment category, unit (cm/inches), enter category-specific measurement fields, notes, tailor notes, fitting preferences |
| **Validation** | Customer must exist; at least one measurement field recommended |
| **System response** | Measurement record created with `recordedAt` |
| **Historical record** | Each update creates a `measurement_history` snapshot (versioning) |
| **Printable** | Measurement sheet available at `/measurements/[id]` with `window.print()` |
| **Next step** | Order Creation (measurement can be attached to order) |

### Step 3: Stitching Order Creation

| Aspect | Detail |
|---|---|
| **Actor** | Receptionist, Owner |
| **Screen** | `/orders/new` |
| **Actions** | Select customer (optional pre-selection via `?customer=`), garment type, attach measurement (validates ownership), set status, expected delivery (default +14 days), total amount, optional advance payment |
| **Validation** | Advance payment ≤ order amount; measurement belongs to selected customer; customer exists |
| **System response** | Order created with `orderNumber` (e.g., `IMR-2026-1031`), derived payment fields |
| **Audit log** | `CREATE` on `stitching_orders`; `CREATE` on `payments` if advance recorded |
| **Historical record** | Order retained even if cancelled (soft delete) |
| **Next step** | Tailor Assignment or Stitching Progress |

### Step 4: Tailor Assignment

| Aspect | Detail |
|---|---|
| **Actor** | Admin, Owner |
| **Screen** | Order detail page → Assign Tailor |
| **Actions** | Select tailor from users with `tailor` role, add notes |
| **Validation** | Tailor user must exist and be active |
| **System response** | `tailor_assignments` record created |
| **Audit log** | `CREATE` on `tailor_assignments` |
| **Next step** | Stitching Progress |

### Step 5: Stitching Progress Tracking

| Aspect | Detail |
|---|---|
| **Actor** | Tailor, Admin, Owner |
| **Screen** | `/tracking` (board) + `/tracking/[id]` (detail) |
| **Actions** | Update order status through lifecycle: Draft → Confirmed → In Progress → Ready → Delivered; reschedule delivery; record progress notes |
| **Status progression** | Draft (10%) → Confirmed (30%) → In Progress (55%) → Ready (85%) → Delivered (100%) |
| **Validation** | Status transitions follow defined order; cannot skip to Delivered without Ready |
| **System response** | Order status updated; `order_status_history` record created with actor and timestamp |
| **Historical record** | Every status transition preserved in `order_status_history` |
| **Notifications** | Smart notifications generated (order ready, overdue, etc.) |
| **Next step** | Quality Check/Trial or Delivery Scheduling |

### Step 6: Quality Check / Trial (Optional)

| Aspect | Detail |
|---|---|
| **Actor** | Tailor, Customer, Owner |
| **Screen** | Order detail → Mark Ready for Trial |
| **Actions** | Mark order as "Ready" (ready for customer trial/fitting); schedule trial date if required |
| **Validation** | Order must be in "In Progress" status |
| **Customer notification** | Optional WhatsApp/SMS (pending client decision from Phase 16) |
| **System response** | Order status = "Ready"; notification created |
| **Outcomes** | Approved → Delivery Scheduling; Alterations needed → back to Stitching Progress |
| **Next step** | Delivery Scheduling |

### Step 7: Delivery Scheduling

| Aspect | Detail |
|---|---|
| **Actor** | Receptionist, Owner |
| **Screen** | `/deliveries` |
| **Actions** | Create delivery record linked to order; set expected delivery date, delivery address, status (pending/out_for_delivery/delivered/overdue); reschedule if needed |
| **Validation** | Order must not be draft or cancelled; delivery address required |
| **System response** | Delivery record created; order linked |
| **Notifications** | Delivery due today/tomorrow/overdue smart notifications |
| **Next step** | Delivery Execution |

### Step 8: Delivery Execution

| Aspect | Detail |
|---|---|
| **Actor** | Delivery staff, Owner |
| **Screen** | `/deliveries` → Confirm Delivery |
| **Actions** | Mark delivery as delivered; set actual delivery date |
| **Validation** | Only confirmed delivery marks order as delivered; delivery confirmation does NOT settle payment |
| **System response** | Order status = "Delivered"; `actualDelivery` set; delivery status = "delivered" |
| **Audit log** | `UPDATE` on `stitching_orders` and `deliveries` |
| **Next step** | Payment Collection (final payment) |

### Step 9: Payment Collection

| Aspect | Detail |
|---|---|
| **Actor** | Receptionist, Owner |
| **Screen** | `/payments` + order detail → Record Payment |
| **Actions** | Record payment against order: amount, method (cash/UPI/card/bank/online), type (advance/partial/final/refund), date, transaction reference, notes |
| **Validation** | Amount ≤ outstanding balance; cancelled orders cannot receive new payments (except refunds); receipt number auto-generated |
| **System response** | Payment record created; order `totalPaid`/`outstanding`/`paymentStatus` derived |
| **Historical record** | Refunds flagged (`isRefunded`) but records retained — never deleted |
| **Receipt** | Printable receipt at payment detail view |
| **Next step** | Order Completion when fully paid |

### Step 10: Order Completion

| Aspect | Detail |
|---|---|
| **Actor** | System (derived) |
| **Screen** | `/orders/[id]` (order detail shows completion) |
| **Conditions** | Order status = "Delivered" AND payment status = "Paid" |
| **System response** | Order marked complete in UI; visible in reports as completed |
| **Historical record** | Full order history retained: customer, measurements, status transitions, payments, deliveries |
| **Reports** | Order appears in completed orders analytics |

---

## 5. Exception Paths

### Order Cancellation

| Aspect | Detail |
|---|---|
| **Trigger** | User cancels order at any stage before delivery |
| **Action** | Set order status = "Cancelled"; record cancellation reason |
| **Payment impact** | Cancelled orders cannot carry collectable balance; outstanding set to 0; advances should be refunded (refund payment record) |
| **Delivery impact** | Delivery record blocked for cancelled orders |
| **Audit** | `order_status_history` records cancellation with actor and reason |

### Delivery Rescheduling

| Aspect | Detail |
|---|---|
| **Trigger** | Customer or tailor requests new delivery date |
| **Action** | Update `expectedDelivery` on order and delivery record; sync both |
| **Validation** | Order must not be cancelled |
| **Notifications** | New delivery date smart notification |

### Payment Over-collection

| Aspect | Detail |
|---|---|
| **Trigger** | Payment amount exceeds outstanding balance |
| **Action** | Rejected at API level; error returned to frontend |
| **Exception** | Refund payments allowed on cancelled orders |

---

## 6. Historical Record Support

The production architecture ensures full historical traceability:

| Entity | History Mechanism |
|---|---|
| Customers | Soft delete (`deletedAt`); record never hard-deleted |
| Measurements | `measurement_history` table stores versioned snapshots on every update |
| Orders | `order_status_history` records every status transition with actor, timestamp, reason |
| Payments | Refunds flagged (`isRefunded`, `refundedAt`) — records never deleted |
| Deliveries | `actualDelivery` tracks when delivery actually occurred vs expected |
| All entities | `createdAt`, `updatedAt` timestamps; `created_by` attribution |
| System actions | `audit_logs` table records all CREATE/UPDATE/DELETE with user, IP, timestamps |

---

## 7. Order Status Lifecycle

```
Draft → Confirmed → In Progress → Ready → Delivered
                ↓              ↓
            Cancelled    Cancelled
```

| Status | Description | Can Transition To | Typical Actor |
|---|---|---|---|
| Draft | Order created, not yet confirmed | Confirmed, Cancelled | Receptionist, Owner |
| Confirmed | Order confirmed, production not started | In Progress, Cancelled | Receptionist, Owner |
| In Progress | Stitching underway | Ready, Cancelled | Tailor, Owner |
| Ready | Ready for delivery/trial | Delivered, Cancelled | Tailor, Owner |
| Delivered | Order delivered to customer | Cancelled (rare, with return) | Owner |
| Cancelled | Order cancelled | None (terminal) | Receptionist, Owner |

---

## 8. Payment Status Derivation

Payment status is **always derived** from payment records, never stored redundantly:

| Condition | Payment Status |
|---|---|
| `totalPaid === 0` | `unpaid` |
| `0 < totalPaid < totalAmount` | `partial` |
| `totalPaid >= totalAmount` | `paid` |
| Order cancelled + payments exist | `refunded` |
| Order cancelled + no payments | `unpaid` |

This matches the existing application's `deriveOrderPayments()` logic in `data-store.ts`.

---

## 9. Notification Triggers (Smart Notifications)

| Type | Trigger Condition | Recipient |
|---|---|---|
| `new_customer` | New customer created | All users |
| `new_order` | New order created | All users |
| `payment_received` | Payment recorded | All users |
| `delivery_due_today` | Delivery expected today | All users |
| `delivery_due_tomorrow` | Delivery expected tomorrow | All users |
| `delivery_overdue` | Delivery date passed without delivery | All users |
| `order_ready_for_delivery` | Order status = "Ready" | All users |
| `pending_payment_reminder` | Order unpaid/partial ≥ 7 days | All users |

**Note:** Notification delivery method (in-app only vs email/SMS/WhatsApp) is a pending client decision from Phase 16.

---

## 10. What Is Preserved vs What Is Added

### Preserved (Existing Behavior)
- Customer → measurement → order → tracking → delivery → payment sequence
- Derived payment status (not stored redundantly)
- Soft-delete for customers (inactive, not deleted)
- Printable measurement sheets and receipts
- Category-specific measurement fields (upper/lower/suit + custom)
- Smart notifications (in-app)
- Demo data reset functionality
- Reports with CSV export and print/PDF

### Added (Production Architecture)
- User authentication and sessions
- Role-based access control
- Attribution of all actions to specific users
- Measurement version history
- Order status transition history
- Tailor assignments
- Audit logging
- Multi-user shared database (replaces localStorage)
- File/object storage (pending client approval for photos)
- External notifications (pending client approval)

**No existing business logic is modified in this phase.** The workflow documentation reflects the current application's behavior augmented with production-grade traceability and multi-user support.