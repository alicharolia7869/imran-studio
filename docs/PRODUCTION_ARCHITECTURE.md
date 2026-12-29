# Production Architecture — Imran Studio Tailoring Management System

**Phase:** 17 — Final Production Architecture (Planning & Documentation Only)  
**Status:** Architecture design document. No implementation performed in this phase.  
**Scope:** Analysis of existing application + target production architecture design.

---

## 1. Current Architecture Audit

### 1.1 Frontend Architecture

| Aspect | Current State |
|---|---|
| Framework | Next.js 16.5.1 (App Router), React 19.3.1, TypeScript 5 |
| Styling | Tailwind CSS 4.3.3, Radix UI primitives, Lucide icons |
| Forms | React Hook Form 7 + Zod 4 validation |
| Charts | Recharts 3.11.3 |
| State | Services layer over `localStorage` (Zustand store defined but unused) |
| Data persistence | Browser `localStorage` (9 storage keys) |
| Build tool | Turbopack (via Next.js) |
| Linting | ESLint 10 + `eslint-config-next` |
| Build output | Static prerendered + server-rendered dynamic routes |

### 1.2 Routes (15 total)

| Route | Type | Purpose |
|---|---|---|
| `/` | Static | Welcome / client presentation landing |
| `/dashboard` | Static | Business overview with smart alerts, KPIs, recent orders |
| `/customers` | Static | Customer list, search, filters, pagination, CRUD |
| `/customers/[id]` | Dynamic | Customer 360° profile, order/payment/measurement history |
| `/measurements` | Static | Measurement register, category filter, pagination |
| `/measurements/[id]` | Dynamic | Printable measurement sheet |
| `/orders` | Static | Order register with advanced filters, pagination |
| `/orders/new` | Dynamic | Create order with optional advance payment |
| `/orders/[id]` | Dynamic | Order detail, payment history, lifecycle actions |
| `/tracking` | Static | Stitching progress board, progress bars |
| `/tracking/[id]` | Dynamic | Production timeline, progress update |
| `/deliveries` | Static | Delivery management derived from orders |
| `/payments` | Static | Payment ledger, receipts, refunds |
| `/reports` | Static | Reports & analytics, charts, CSV/PDF export |
| `/settings` | Static | Demo data, business profile, garment types, notifications |

### 1.3 Data Layer

- **Storage:** `localStorage` only (browser-local, device-specific)
- **Keys:** customers, measurements, orders, payments, deliveries, notifications, notificationPreferences, notificationLastCheck, demoMeta
- **Pattern:** Shared data-store helpers (`data-store.ts`) with derived payment state
- **Services:** 9 service modules (customer, measurement, order, payment, delivery, notification, report, search, demo) — all async with simulated latency
- **Demo data:** 20 customers, 30 orders, measurements, payments, deliveries (all fictional)

### 1.4 Authentication & Authorization

| Aspect | Current State |
|---|---|
| Authentication | None implemented |
| Authorization | None implemented |
| User management | None implemented |
| Session management | None implemented |
| Role-based access | None implemented |

### 1.5 Environment Configuration

| Aspect | Current State |
|---|---|
| `.env` files | None present |
| Environment variables | None configured |
| Build-time config | `next.config.ts` (minimal, Turbopack CSS rule only) |
| Runtime config | None |

### 1.6 Deployment Configuration

| Aspect | Current State |
|---|---|
| Deployment target | None configured |
| Hosting | None (local development only) |
| CI/CD | None configured |
| Build scripts | `dev`, `build`, `start`, `lint`, `test` |

### 1.7 Technical Limitations Identified

1. **No backend API** — all logic runs in the browser; no server-side data validation or business logic enforcement
2. **No database** — `localStorage` is device-local, not shared, not backed up, not multi-user
3. **No authentication** — any user can access all data; no user accounts, no access control
4. **No multi-user support** — data is siloed to a single browser/device
5. **No file/image storage** — no support for customer photos, measurement sheet attachments, receipt images
6. **No real-time notifications** — notifications are stored in `localStorage`, no push/email/SMS delivery
7. **No audit logging** — no tracking of who changed what and when
8. **No backup/recovery** — data loss on browser cache clear or device change
9. **No environment separation** — no dev/staging/prod configuration
10. **Unused Zustand store** — `useAppStore.ts` is defined but not imported anywhere
11. **Static placeholders** — header user block and theme button have no handler

---

## 2. Target Production Architecture

### 2.1 Architecture Overview

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                           CLIENT LAYER (Browser)                             │
├─────────────────────────────────────────────────────────────────────────────┤
│  Next.js 16 Frontend (App Router)                                           │
│  • UI components (unchanged)                                                │
│  • React Hook Form + Zod validation                                         │
│  • API client layer (fetch/axios to backend)                                │
│  • Authentication state (JWT/session)                                       │
└─────────────────────────────────────────────────────────────────────────────┘
                              │ HTTPS / REST / JSON
                              ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                         API GATEWAY LAYER                                    │
├─────────────────────────────────────────────────────────────────────────────┤
│  Next.js API Routes OR Node.js/Express backend                              │
│  • Authentication middleware (JWT verification)                             │
│  • Authorization middleware (RBAC)                                          │
│  • Request validation (Zod schemas)                                         │
│  • Rate limiting                                                            │
│  • Error handling & logging                                                 │
└─────────────────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                         DATA LAYER                                           │
├─────────────────────────────────────────────────────────────────────────────┤
│  PostgreSQL Database                                                        │
│  • Users, Roles, Customers, Measurements, Orders                            │
│  • Payments, Deliveries, Notifications, Audit Logs                          │
│  • Connection pooling                                                       │
└─────────────────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                    FILE & NOTIFICATION SERVICES                               │
├─────────────────────────────────────────────────────────────────────────────┤
│  Object Storage (S3-compatible) — customer photos, attachments              │
│  Notification Service — email/SMS/WhatsApp (pending client decision)        │
└─────────────────────────────────────────────────────────────────────────────┘
```

### 2.2 Technology Stack Decisions

| Layer | Current | Production | Rationale |
|---|---|---|---|
| Frontend | Next.js 16 | Next.js 16 (retained) | Minimize disruption, leverage existing code |
| Backend | None (client-only) | Next.js API Routes or Node.js | Keeps full-stack TypeScript, single repo |
| Database | localStorage | PostgreSQL | Relational, ACID, multi-user, backed up |
| ORM/Query | None | Prisma or Drizzle | Type-safe, migrations, existing TS types align |
| Auth | None | NextAuth.js or custom JWT | Industry standard, session management |
| File storage | None | S3-compatible (or local) | Customer photos, document attachments |
| Notifications | localStorage only | Email/SMS/WhatsApp API | Pending client decision (Phase 16) |
| Hosting | Local | Vercel (frontend) + backend host | Vercel compatibility with existing Next.js |
| Caching | None | Redis (optional, future) | Premature optimization — deferred |

### 2.3 Component Responsibilities

| Component | Responsibility |
|---|---|
| Frontend (Next.js) | UI rendering, client-side validation, API consumption, auth state |
| API Layer | Request routing, auth middleware, RBAC, validation, business logic orchestration |
| Database | Persistent storage, referential integrity, indexing, queries |
| Object Storage | Customer photos, measurement sheet PDFs, receipt images |
| Notification Service | Outbound emails, SMS, WhatsApp messages (pending client approval) |

### 2.4 Data Flow (Read)

```
User Action → Frontend Component → API Client (fetch) → API Route → Auth Check → 
Database Query → Response JSON → Frontend State Update → UI Re-render
```

### 2.5 Data Flow (Write)

```
User Action → Form Validation (Zod) → API Client → API Route → Auth + RBAC → 
Business Logic Validation → Database Transaction → Response → UI Update
```

---

## 3. Confirmed vs Proposed Architecture Decisions

### Confirmed (based on existing code)

- Next.js 16 App Router frontend retained
- React Hook Form + Zod for form validation retained
- Existing business workflow (customer → measurement → order → tracking → delivery → payment) preserved
- Navy/gold design system retained
- Existing type definitions (Customer, Order, Payment, Delivery, Measurement, Notification) inform schema design

### Proposed (pending client approval — NOT decisions)

- PostgreSQL database (recommended replacement for localStorage)
- Authentication system (recommended; none exists currently)
- Role-based access control (recommended)
- File/image storage (recommended if client requests customer photographs)
- External notification service (pending client decision from Phase 16)

---

## 4. Existing Technical Limitations Summary

| # | Limitation | Impact | Production Mitigation |
|---|---|---|---|
| 1 | localStorage persistence | Data not shared across devices, no backup | PostgreSQL database |
| 2 | No authentication | No user accounts, no access control | Auth system + RBAC |
| 3 | No backend API | No server-side validation or logic | API layer (Next.js API routes or Node.js) |
| 4 | No file storage | No customer photos or attachments | Object storage (S3-compatible) |
| 5 | No notifications | No email/SMS/WhatsApp delivery | Notification service (pending client decision) |
| 6 | No audit logging | No change tracking | Audit log table + middleware |
| 7 | No environment config | No dev/staging/prod separation | Environment variables + hosting config |
| 8 | No CI/CD | Manual deployment | GitHub Actions / Vercel integration |

**Next step:** Review `DATABASE_SCHEMA.md`, `API_ARCHITECTURE.md`, `SECURITY_ARCHITECTURE.md`, `DEPLOYMENT_ARCHITECTURE.md`, and `BUSINESS_WORKFLOW.md` for detailed designs.