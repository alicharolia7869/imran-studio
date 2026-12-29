# API Architecture — Imran Studio Tailoring Management System

**Phase:** 17 — Final Production Architecture (Planning & Documentation Only)  
**Status:** API design document. No API routes implemented in this phase.  
**Scope:** RESTful API design for the production backend, replacing the existing service-over-`localStorage` layer.

---

## 1. Current API State

The existing application has **no backend API**. All data access is through service modules that read/write `localStorage` directly in the browser:

| Service | Storage Key | Pattern |
|---|---|---|
| `customer.service.ts` | `imran-studio-customers` | CRUD over localStorage |
| `measurement.service.ts` | `imran-studio-measurements` | CRUD over localStorage |
| `order.service.ts` | `imran-studio-orders` | CRUD over localStorage |
| `payment.service.ts` | `imran-studio-payments` | CRUD over localStorage |
| `delivery.service.ts` | `imran-studio-deliveries` | CRUD over localStorage |
| `notification.service.ts` | `imran-studio-notifications` | CRUD over localStorage |
| `report.service.ts` | All keys | Aggregated reads + analytics |
| `search.service.ts` | All keys | Unified search |
| `demo.service.ts` | All keys | Seed + reset demo data |

All services are async with simulated latency (100–400 ms) to mimic network calls.

---

## 2. Target API Design

### 2.1 Design Principles

| Principle | Description |
|---|---|
| RESTful | Resource-oriented URLs, standard HTTP methods |
| JSON | All request/response bodies are JSON |
| Stateless | No server-side sessions; JWT-based authentication |
| Versioned | API version prefix (`/api/v1`) |
| Consistent errors | Standard error response format |
| Paginated | List endpoints support `page` and `limit` query params |
| Validated | All inputs validated with Zod schemas |
| Authenticated | All mutating endpoints require authentication; read endpoints require authentication with optional public access |

### 2.2 Base URL

```
Production:  https://api.imranstudio.example.com/api/v1
Development: http://localhost:3000/api/v1
```

### 2.3 Authentication

All authenticated requests include a Bearer token:

```
Authorization: Bearer <access_token>
```

Access tokens are JWTs issued on login. Refresh tokens are used to obtain new access tokens.

---

## 2.4 API Endpoints by Domain

### Authentication

| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| POST | `/auth/register` | Register new user | No |
| POST | `/auth/login` | Authenticate user, return tokens | No |
| POST | `/auth/refresh` | Refresh access token | No (refresh token) |
| POST | `/auth/logout` | Invalidate refresh token | Yes |
| GET | `/auth/me` | Get current user profile | Yes |
| PUT | `/auth/profile` | Update current user profile | Yes |
| PUT | `/auth/password` | Change password | Yes |

### Users (Admin only)

| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| GET | `/users` | List users (paginated) | Yes (admin) |
| GET | `/users/:id` | Get user by ID | Yes (admin) |
| POST | `/users` | Create user | Yes (admin) |
| PUT | `/users/:id` | Update user | Yes (admin) |
| DELETE | `/users/:id` | Deactivate user (soft delete) | Yes (admin) |
| GET | `/users/:id/roles` | Get user roles | Yes (admin) |
| PUT | `/users/:id/roles` | Assign roles to user | Yes (admin) |

### Roles (Admin only)

| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| GET | `/roles` | List all roles | Yes (admin) |
| POST | `/roles` | Create role | Yes (admin) |
| PUT | `/roles/:id` | Update role | Yes (admin) |
| DELETE | `/roles/:id` | Delete role (if not system) | Yes (admin) |

### Customers

| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| GET | `/customers` | List customers (paginated, filtered, sorted) | Yes |
| GET | `/customers/:id` | Get customer by ID | Yes |
| POST | `/customers` | Create customer | Yes |
| PUT | `/customers/:id` | Update customer | Yes |
| DELETE | `/customers/:id` | Deactivate customer (soft delete) | Yes |
| GET | `/customers/:id/orders` | Get customer's orders | Yes |
| GET | `/customers/:id/measurements` | Get customer's measurements | Yes |
| GET | `/customers/:id/payments` | Get customer's payments | Yes |

### Measurements

| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| GET | `/measurements` | List measurements (paginated, filtered) | Yes |
| GET | `/measurements/:id` | Get measurement by ID | Yes |
| POST | `/measurements` | Create measurement | Yes |
| PUT | `/measurements/:id` | Update measurement (creates history record) | Yes |
| DELETE | `/measurements/:id` | Delete measurement | Yes |
| GET | `/measurements/:id/history` | Get measurement version history | Yes |
| GET | `/customers/:customerId/measurements` | Get measurements for a customer | Yes |

### Garment Categories

| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| GET | `/garment-categories` | List all active categories | Yes |
| POST | `/garment-categories` | Create category (admin) | Yes (admin) |
| PUT | `/garment-categories/:id` | Update category (admin) | Yes (admin) |

### Stitching Orders

| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| GET | `/orders` | List orders (paginated, filtered, sorted) | Yes |
| GET | `/orders/:id` | Get order by ID with details | Yes |
| POST | `/orders` | Create order | Yes |
| PUT | `/orders/:id` | Update order | Yes |
| DELETE | `/orders/:id` | Cancel order | Yes |
| PATCH | `/orders/:id/status` | Update order status | Yes |
| POST | `/orders/:id/payments` | Record payment for order | Yes |
| GET | `/orders/:id/payments` | Get order's payment history | Yes |
| GET | `/orders/:id/deliveries` | Get order's delivery records | Yes |
| GET | `/orders/:id/status-history` | Get order status transition history | Yes |
| POST | `/orders/:id/tailor-assignments` | Assign tailor to order | Yes (admin/owner) |

### Order Items

| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| GET | `/orders/:orderId/items` | Get order items | Yes |
| POST | `/orders/:orderId/items` | Add item to order | Yes |
| PUT | `/orders/:orderId/items/:itemId` | Update order item | Yes |
| DELETE | `/orders/:orderId/items/:itemId` | Remove order item | Yes |

### Tailor Assignments

| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| GET | `/tailor-assignments` | List assignments (filtered by tailor/order) | Yes |
| POST | `/tailor-assignments` | Create assignment | Yes (admin) |
| PUT | `/tailor-assignments/:id` | Update assignment | Yes (admin) |
| DELETE | `/tailor-assignments/:id` | Remove assignment | Yes (admin) |

### Order Status History

| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| GET | `/orders/:orderId/status-history` | Get status transition history | Yes |

### Deliveries

| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| GET | `/deliveries` | List deliveries (paginated, filtered) | Yes |
| GET | `/deliveries/:id` | Get delivery by ID | Yes |
| POST | `/deliveries` | Create delivery record | Yes |
| PUT | `/deliveries/:id` | Update delivery | Yes |
| PATCH | `/deliveries/:id/status` | Update delivery status | Yes |
| POST | `/deliveries/:id/confirm` | Confirm delivery | Yes |

### Payments

| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| GET | `/payments` | List payments (paginated, filtered) | Yes |
| GET | `/payments/:id` | Get payment by ID | Yes |
| POST | `/payments` | Record a payment | Yes |
| PUT | `/payments/:id` | Update payment | Yes |
| POST | `/payments/:id/refund` | Refund a payment | Yes |
| GET | `/payments/receipt/:receiptNumber` | Get receipt details | Yes |
| GET | `/payments/summary` | Get payment summary stats | Yes |

### Expenses (Pending Client Approval)

| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| GET | `/expenses` | List expenses | Yes |
| POST | `/expenses` | Create expense | Yes |
| PUT | `/expenses/:id` | Update expense | Yes |
| DELETE | `/expenses/:id` | Delete expense | Yes |

**Status:** Not implemented — requires client approval from Phase 16 review.

### Notifications

| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| GET | `/notifications` | List user's notifications | Yes |
| PATCH | `/notifications/:id/read` | Mark notification as read | Yes |
| PATCH | `/notifications/read-all` | Mark all as read | Yes |
| DELETE | `/notifications/:id` | Delete notification | Yes |
| GET | `/notifications/preferences` | Get notification preferences | Yes |
| PUT | `/notifications/preferences` | Update notification preferences | Yes |

### Business Settings

| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| GET | `/settings/business` | Get business profile | Yes |
| PUT | `/settings/business` | Update business profile | Yes |
| GET | `/settings/notification-preferences` | Get notification preferences | Yes |
| PUT | `/settings/notification-preferences` | Update preferences | Yes |

### Reports & Analytics

| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| GET | `/reports/overview` | KPI overview for date range | Yes |
| GET | `/reports/sales` | Sales report (daily/weekly/monthly/yearly) | Yes |
| GET | `/reports/orders` | Order report by status/garment | Yes |
| GET | `/reports/customers` | Customer report | Yes |
| GET | `/reports/payments` | Payment report by method/type | Yes |
| GET | `/reports/deliveries` | Delivery performance report | Yes |
| GET | `/reports/summary` | Business summary with observations | Yes |
| GET | `/reports/export` | Export report as CSV | Yes |

### Search

| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| GET | `/search` | Global search across all modules | Yes |
| GET | `/search/suggestions` | Search suggestions for autocomplete | Yes |

### Demo Data (Development/Staging only)

| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| POST | `/demo/install` | Install demo dataset | Yes (admin) |
| POST | `/demo/reset` | Reset demo dataset (destructive) | Yes (admin) |
| GET | `/demo/status` | Get demo data status | Yes |

**Status:** Disabled in production; available only in development/staging environments.

---

## 2.5 Request/Response Examples

### Create Order

**Request:**
```
POST /api/v1/orders
Authorization: Bearer <token>
Content-Type: application/json

{
  "customerId": "uuid-customer",
  "garmentType": "Suit",
  "measurementId": "uuid-measurement",
  "status": "confirmed",
  "expectedDelivery": "2026-12-25",
  "totalAmount": 15000.00,
  "depositAmount": 6000.00,
  "notes": "Customer prefers narrow lapels"
}
```

**Response (201):**
```json
{
  "success": true,
  "data": {
    "id": "uuid-order",
    "orderNumber": "IMR-2026-1031",
    "customerId": "uuid-customer",
    "garmentType": "Suit",
    "measurementId": "uuid-measurement",
    "status": "confirmed",
    "expectedDelivery": "2026-12-25",
    "actualDelivery": null,
    "totalAmount": 15000.00,
    "depositAmount": 6000.00,
    "totalPaid": 6000.00,
    "outstanding": 9000.00,
    "paymentStatus": "partial",
    "notes": "Customer prefers narrow lapels",
    "createdAt": "2026-12-14T08:33:00Z",
    "updatedAt": "2026-12-14T08:33:00Z"
  }
}
```

### List Orders (Paginated)

**Request:**
```
GET /api/v1/orders?page=1&limit=10&status=in_progress&customerId=uuid-customer&sortBy=expectedDelivery&sortDir=asc
Authorization: Bearer <token>
```

**Response (200):**
```json
{
  "success": true,
  "data": [...],
  "meta": {
    "page": 1,
    "limit": 10,
    "total": 45,
    "totalPages": 5
  }
}
```

### Error Response

All errors follow a consistent format:

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Validation failed",
    "details": [
      {
        "field": "email",
        "message": "Invalid email format"
      }
    ]
  }
}
```

### Standard Error Codes

| Code | HTTP Status | Meaning |
|---|---|---|
| `VALIDATION_ERROR` | 400 | Request validation failed |
| `UNAUTHORIZED` | 401 | Authentication required |
| `FORBIDDEN` | 403 | Insufficient permissions |
| `NOT_FOUND` | 404 | Resource not found |
| `CONFLICT` | 409 | Resource conflict (duplicate, etc.) |
| `UNPROCESSABLE` | 422 | Business logic violation |
| `TOO_MANY_REQUESTS` | 429 | Rate limit exceeded |
| `INTERNAL_ERROR` | 500 | Server error |

---

## 2.6 Pagination Standard

All list endpoints support:

| Query Param | Type | Default | Description |
|---|---|---|---|
| `page` | integer | 1 | Page number |
| `limit` | integer | 10 | Items per page (max 100) |
| `sortBy` | string | `createdAt` | Sort field |
| `sortDir` | `asc`\|`desc` | `desc` | Sort direction |

Response meta:
```json
{
  "page": 1,
  "limit": 10,
  "total": 100,
  "totalPages": 10
}
```

---

## 2.7 Filtering Standards

Common filter query parameters:

| Param | Applies To | Type |
|---|---|---|
| `status` | orders, deliveries | string |
| `paymentStatus` | orders | string |
| `method` | payments | string |
| `paymentType` | payments | string |
| `garmentType` | orders, measurements | string |
| `customerId` | orders, measurements, payments, deliveries | UUID |
| `dateFrom` / `dateTo` | orders, payments, deliveries | ISO date |
| `isRead` | notifications | boolean |
| `priority` | notifications | string |
| `search` | all list endpoints | string (full-text) |

---

## 2.8 Rate Limiting

| Endpoint Type | Limit | Window |
|---|---|---|
| Auth (login/register) | 5 requests | 1 minute |
| Write (POST/PUT/DELETE) | 100 requests | 1 minute |
| Read (GET) | 300 requests | 1 minute |
| Search | 30 requests | 1 minute |

Rate limits are per IP address; authenticated users may have higher limits.

---

## 2.9 Frontend Integration

The existing frontend service layer will be replaced with an API client (fetch wrapper) that:

1. Attaches `Authorization: Bearer <token>` header to all requests
2. Handles 401 responses by attempting token refresh
3. Handles 403 responses by redirecting to an access-denied page
4. Transforms API responses to match existing frontend type interfaces
5. Maintains optimistic UI updates where appropriate

Existing Zod validation schemas in `src/lib/validations.ts` will be shared between frontend and backend.

---

## 2.10 API vs Existing Service Layer Comparison

| Aspect | Existing (localStorage) | Production (API) |
|---|---|---|
| Location | Browser client | Server |
| Authentication | None | JWT required |
| Authorization | None | RBAC enforced |
| Validation | Client-side Zod only | Server-side Zod + client-side |
| Data persistence | localStorage (device-local) | PostgreSQL (shared, backed up) |
| Concurrency | Last-write-wins | Database transactions |
| Audit trail | None | Audit logs + status history |
| Multi-user | No | Yes |
| Rate limiting | None | IP-based + user-based |
| File uploads | None | Object storage via API |

**No existing code is modified or deleted in this phase.** The API design is documentation only.