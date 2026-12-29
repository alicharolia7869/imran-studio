# Administrator Guide — Imran Studio

Welcome to Imran Studio, the Tailoring Management System. This guide helps administrators manage customers, orders, measurements, deliveries, payments, and customer tracking.

## 1. Logging In

1. Open the application in your browser.
2. You will be redirected to `/login` if not authenticated.
3. Enter your email and password.
4. Click **Login**.
5. You will be redirected to the dashboard.

**Default credentials:** The system seeds a default admin account on first run. Check your setup documentation for the initial email and password. Change it immediately after first login.

## 2. Registering Customers

1. From the dashboard, navigate to **Customers**.
2. Click **Add Customer**.
3. Fill in:
   - Full Name
   - Phone Number
   - Email Address
4. Click **Save**.
5. The customer is now available for order creation.

## 3. Adding Measurements

1. Navigate to **Customers** and select a customer.
2. Click **Add Measurements** on the customer's profile.
3. Select the garment type (e.g., Shirt, Trouser, Suit, Kurta).
4. Enter the relevant measurements (chest, waist, sleeve length, etc.).
5. Add any tailor notes or fitting preferences.
6. Click **Save**.

Measurements are linked to the customer and can be reused when creating orders.

## 4. Creating Stitching Orders

1. Navigate to **Orders**.
2. Click **Create Order**.
3. Select a customer from the dropdown.
4. Select the garment type.
5. Enter quantity and total amount.
6. Set the expected delivery date.
7. Add any customer-safe order notes.
8. Click **Create**.

The order is created with status "Draft" and an order number (e.g., `IMR-2026-1001`).

## 5. Updating Order Progress

1. Navigate to **Orders** and open an order.
2. Use the status dropdown to update the order status:
   - Draft → Confirmed → In Progress → Ready → Delivered
3. Each status change is recorded in the order history with timestamp and reason.
4. Optionally, add a reason for the status change.
5. Click **Save**.

The customer can view this progress through their tracking link.

## 6. Scheduling Deliveries

1. Open an order with status "Ready".
2. Navigate to the **Delivery** section.
3. Set:
   - Expected delivery date
   - Delivery address
   - Delivery notes
4. Click **Schedule Delivery**.
5. When the order is handed over, mark the delivery as **Delivered**.
6. The actual delivery date is recorded.

## 7. Recording Payments

1. Open an order.
2. Navigate to the **Payments** section.
3. Record a payment:
   - Amount
   - Payment method (Cash, Card, Bank Transfer, UPI)
   - Payment type (Advance, Partial, Full)
   - Optional receipt number
4. Click **Record Payment**.

The system automatically calculates:
- Total paid
- Outstanding balance
- Payment status (Unpaid, Partial, Paid)

## 8. Viewing Reports

1. Navigate to **Reports**.
2. View summary statistics:
   - Total customers
   - Active orders
   - Completed orders
   - Total order value
   - Total received
   - Pending payments
3. Use filters to view data by date range, status, or garment type.

## 9. Managing Staff Accounts

1. Navigate to **Settings** > **Users** (admin only).
2. View all staff accounts.
3. Click **Create User** to add a new staff member.
4. Select the appropriate role:
   - **Admin** — Full access to all features
   - **Staff** — Limited access (customers, orders, deliveries, payments)
5. Set email, password, and full name.
6. Click **Create**.

## 10. Managing Customer Tracking

Customer tracking allows customers to check their order progress online without contacting the studio.

### Generate a Tracking Link

1. Open an order in the admin dashboard.
2. Scroll to the **Customer Tracking Access** section.
3. Click **Generate Tracking Link**.
4. A secure, unpredictable tracking link is created (valid for 30 days).
5. Click **Copy Link** to copy it to your clipboard.
6. Share the link with the customer via WhatsApp, SMS, or in person.

### WhatsApp Integration

If WhatsApp is configured and the customer has opted in:
1. Click **Send via WhatsApp** on the tracking access card.
2. The system sends an order confirmation message with the tracking link.
3. The message respects the customer's notification preferences.

### Revoke a Tracking Link

1. Open the order's tracking access card.
2. Click **Revoke Tracking Access**.
3. The link becomes invalid immediately. The customer can no longer use it.

### View Tracking Activity

The tracking access card shows:
- Whether the link is active or revoked
- Expiration date
- Number of times the customer accessed it
- Recent access events (date, success/failure)

## Security Notes

- Tracking links use unpredictable tokens (not sequential IDs).
- Links expire after 30 days by default.
- Links can be revoked at any time by the admin.
- Only the customer linked to the order can access it via the token.
- Tracking access is logged for audit purposes.
