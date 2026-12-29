# Demo Presentation Checklist — Imran Studio Tailoring Management System

**Phase:** 16 — Client Feedback & Requirement Collection  
**Purpose:** Step-by-step professional presentation flow for client review with Imran.  
**Status:** Ready for use — no client responses required.

---

## Pre-Demo Setup

- [ ] Application builds successfully (`npm run build`)
- [ ] Demo data is seeded (20 customers, 30 orders, measurements, payments, deliveries)
- [ ] Welcome page loads at `/` with demo mode banner visible
- [ ] All navigation routes accessible: Dashboard, Customers, Measurements, Orders, Tracking, Deliveries, Payments, Reports, Settings
- [ ] localStorage contains demo dataset (not overwritten with real client data)
- [ ] Browser console free of errors

---

## Presentation Flow

### Step 1 — Welcome & Demo Overview (`/`)
- [ ] Show welcome page with demo mode banner (fictional data warning)
- [ ] Review demo status cards: customer count, order count, payment count, delivery count
- [ ] Walk through 9-step client presentation flow
- [ ] Quick access: Customers, Orders, Reports cards

### Step 2 — Dashboard Overview (`/dashboard`)
- [ ] Smart Alerts: overdue deliveries, due today, upcoming, ready for delivery, pending payments, new orders, new customers
- [ ] Stat cards: total customers, orders, order value, received, pending balance, received today/month, paid orders
- [ ] Recent orders table with status/payment badges
- [ ] Upcoming deliveries panel
- [ ] Recent customers panel
- [ ] Order status overview with progress bars
- [ ] Quick actions grid

### Step 3 — Customer Management (`/customers`)
- [ ] Customer list with search (name/phone/email/city), date-range filter, has-orders/repeat toggles
- [ ] Sort by name/date/orders/total spent; pagination
- [ ] Columns: avatar, phone, email, address/city, order count, total spent, active/inactive badge
- [ ] Add/edit/delete customer (soft delete → inactive)
- [ ] Duplicate phone guard

### Step 4 — Customer Measurements (`/customers/[id]` → Measurements tab)
- [ ] Open a customer profile
- [ ] Review 6 mini stats: total orders, completed, active, order value, total paid, outstanding
- [ ] Order history table
- [ ] Payment history table
- [ ] Measurements table (garment, measurements, recorded date)
- [ ] Quick actions: view measurements, view orders, record payment, create order, WhatsApp message

### Step 5 — Measurement History & Print (`/measurements` → `/measurements/[id]`)
- [ ] Measurement register list with search by customer/garment, category filter, sort, pagination
- [ ] Add measurement dialog (category-conditional fields: upper/lower/suit + custom fields, units cm/in)
- [ ] Open a measurement record — printable measurement sheet
- [ ] Print sheet via `window.print()`
- [ ] Notes, tailor notes, fitting preferences visible

### Step 6 — Stitching Order Management (`/orders` → `/orders/new`)
- [ ] Order list with search, status/garment/payment filters, overdue toggle, date ranges
- [ ] Create new order: customer select, garment type, measurement attach, status, expected delivery, amount
- [ ] Optional advance payment block (amount, method, date)
- [ ] Sticky order summary sidebar

### Step 7 — Order Status Tracking (`/tracking` → `/tracking/[id]`)
- [ ] Tracking board: active/ready/delivered/all pills with counts
- [ ] Progress bar per order (Draft 10% → Delivered 100%)
- [ ] Overdue badge on late orders
- [ ] Order detail: 5-step production timeline (Order Placed → Confirmed → In Production → Ready → Delivered)
- [ ] Update progress, reschedule delivery, confirm delivery

### Step 8 — Delivery Scheduling (`/deliveries`)
- [ ] Delivery list derived from orders (draft/cancelled excluded)
- [ ] Filter tabs: All / Today / Upcoming / Overdue / Ready / Scheduled / Completed
- [ ] Status badges: Delivered, Overdue, Due Today, Ready for Delivery, Pending, Upcoming
- [ ] Actions: Track, Reschedule, Confirm Delivery

### Step 9 — Payment Management (`/payments`)
- [ ] Payment ledger with stat cards: total order value, total received, pending balance, received today
- [ ] Filters: paid/partial/unpaid status, method (cash/UPI/card/bank/online), type (advance/partial/final/refund), date range
- [ ] Record payment dialog (outstanding amount, type, method, date, reference, notes)
- [ ] View receipt — printable receipt modal
- [ ] Refund (flags `isRefunded`, retains history)

### Step 10 — Reports & Analytics (`/reports`)
- [ ] Date filter presets: Today, Last 7/30 days, This Month, Last Month, This Year, Custom range
- [ ] KPI cards: revenue, received, outstanding, orders, completed %, active, cancelled, customers, new customers, upcoming deliveries
- [ ] Charts: monthly revenue, order status donut, garment category bars, payment method donut, delivery performance
- [ ] Detail tabs: Sales, Orders, Customers, Payments, Deliveries, Business Summary (each with CSV export)
- [ ] Print / Save as PDF (browser print dialog)

### Step 11 — Settings & Demo Controls (`/settings`)
- [ ] Demo Data tab: live counts, reset demo data (destructive, restores seed dataset)
- [ ] Business Profile tab: studio name, phone, email, address (persists to localStorage, used on receipts)
- [ ] Garment Types / Measurement Fields / Appearance tabs (informational, fixed for this release)
- [ ] Notifications tab: delivery reminders, overdue alerts, payment notifications, order status notifications
- [ ] Demo Mode badge visible on settings header

### Step 12 — Global Search & Notifications
- [ ] Ctrl/⌘+K opens global search across customers/orders/payments/deliveries/measurements
- [ ] Notification bell with unread count, smart notification types, mark as read/dismiss

---

## Demo Script (Talking Points)

1. **Welcome:** "This is Imran Studio — a complete tailoring management system. All data shown is fictional demo data. You can reset it at any time from Settings."
2. **Dashboard:** "Real-time overview of your business: alerts for overdue deliveries, pending payments, and today's schedule."
3. **Customers:** "Full customer management with order history, payment history, and measurements — plus WhatsApp integration."
4. **Measurements:** "Category-specific measurement forms with printable sheets for the tailor."
5. **Orders:** "Create orders with optional advance payments. Track garment, amount, and expected delivery."
6. **Tracking:** "Visual production timeline from order placed to delivery, with progress bars and rescheduling."
7. **Deliveries:** "Dispatch-focused view with status tracking and delivery confirmation."
8. **Payments:** "Complete payment ledger with receipts, refunds, and automatic outstanding balance calculation."
9. **Reports:** "Analytics with charts, KPIs, CSV export, and printable business summary."
10. **Settings:** "Demo data controls, business profile (used on receipts), and notification preferences."

---

## Post-Demo

- [ ] Collect client feedback using CLIENT_FEEDBACK.md
- [ ] Record priority classifications using FEATURE_PRIORITY.md
- [ ] Schedule follow-up review session
- [ ] Document approved changes for Phase 17 implementation planning