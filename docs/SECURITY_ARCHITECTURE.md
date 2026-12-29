# Security Architecture — Imran Studio Tailoring Management System

**Phase:** 17 — Final Production Architecture (Planning & Documentation Only)  
**Status:** Security design document. No security features implemented in this phase.  
**Scope:** Authentication, authorization, data protection, and security recommendations for production deployment.

---

## 1. Current Security State (Audit)

The existing application has **no security implementation**:

| Security Area | Current State | Gap |
|---|---|---|
| Authentication | None — no login, no users | No identity verification |
| Authorization | None — all data accessible to anyone | No role-based access control |
| Password management | N/A | No password storage or hashing |
| Session management | None | No sessions, no tokens |
| API security | N/A | No API exists; localStorage accessed directly |
| Input validation | Client-side Zod only | No server-side validation |
| Data encryption | None — localStorage is plaintext | Data readable by anyone with device access |
| File upload security | N/A | No file upload capability |
| Audit logging | None | No change tracking |
| Environment secrets | None — no `.env` file | No secret management |
| CORS | N/A | No cross-origin concerns (single-origin) |
| CSRF protection | None | No state-changing operations requiring CSRF |
| XSS protection | Basic React escaping | No Content Security Policy |
| Rate limiting | None | No abuse protection |
| Backup encryption | N/A | No backups exist |

**Critical finding:** Customer data (names, phones, addresses, order values, payment records) is stored in plaintext `localStorage` with zero access controls. Any person with access to the browser/device can view, modify, or delete all data.

---

## 2. Authentication Architecture

### 2.1 Recommended Approach

Use **NextAuth.js** or a custom **JWT-based authentication** system integrated with Next.js API routes.

| Component | Recommendation | Rationale |
|---|---|---|
| Auth library | NextAuth.js or custom JWT | Next.js native, minimal additional deps |
| Token type | Access token (JWT, short-lived) + Refresh token (long-lived) | Standard pattern, allows token revocation |
| Password hashing | bcrypt or argon2 | Industry standard, resistant to brute force |
| Session storage | HTTP-only, Secure, SameSite cookies | Prevents XSS token theft |
| Password policy | Min 8 chars, complexity check | Basic security hygiene |
| MFA | Optional (future) | Not required for MVP; defer to client decision |

### 2.2 Authentication Flow

```
1. User submits login credentials (email + password)
2. Backend validates credentials against `users` table
3. Backend issues:
   - Access token (JWT, 15 min expiry) — HTTP-only cookie
   - Refresh token (7 day expiry) — HTTP-only cookie
4. Frontend stores nothing in localStorage; tokens in cookies only
5. Each API request includes access token automatically (cookie)
6. On 401, frontend uses refresh token to obtain new access token
7. On refresh token expiry, user re-authenticates
```

### 2.3 Password Security

| Control | Specification |
|---|---|
| Hashing algorithm | bcrypt (cost factor 12) or argon2id |
| Password storage | Hash only — never plaintext |
| Password reset | Time-limited token emailed to user |
| Password change | Requires current password verification |
| Account lockout | 5 failed attempts → 15 minute lockout |
| Password reuse | Prevent last 5 passwords (future enhancement) |

---

## 3. Authorization Architecture (RBAC)

### 3.1 Role Definitions (Proposed)

| Role | Description | Permissions |
|---|---|---|
| `owner` | Business owner; full access | All permissions |
| `admin` | Administrative staff; user management | All except billing/account deletion |
| `tailor` | Production staff; measurement & order tracking | View/create measurements, update order status, view deliveries |
| `receptionist` | Front desk; customer & order management | Create customers, create orders, record payments, view reports |

### 3.2 Permission Model

| Resource | Create | Read | Update | Delete |
|---|---|---|---|---|
| Customers | owner, admin, receptionist | All roles | owner, admin, receptionist | owner, admin |
| Measurements | owner, admin, tailor, receptionist | All roles | owner, admin, tailor | owner, admin |
| Orders | owner, admin, receptionist | All roles | owner, admin, receptionist | owner, admin |
| Order status | owner, admin, tailor | All roles | owner, admin, tailor | owner, admin |
| Payments | owner, admin, receptionist | All roles | owner, admin | owner, admin |
| Deliveries | owner, admin, receptionist | All roles | owner, admin, receptionist | owner, admin |
| Reports | All roles | All roles | N/A | N/A |
| Settings | owner, admin | All roles | owner, admin | owner |
| Users | owner, admin | owner, admin | owner, admin | owner |

### 3.3 Authorization Enforcement

- **Middleware level:** Route protection (authentication required for all `/api/v1/*` except auth endpoints)
- **Controller level:** RBAC check on each endpoint (role-based permission validation)
- **Data level:** Row-level security — users can only access data they own or are permitted to see (e.g., tailor sees only assigned orders)
- **Frontend level:** UI hides/shows navigation items based on user role (defense in depth; server-side enforcement is authoritative)

---

## 4. Data Protection

### 4.1 Data at Rest

| Data | Protection | Notes |
|---|---|---|
| Passwords | bcrypt/argon2 hashed | Never stored plaintext |
| Personal data (PII) | Encrypted fields (optional) | Customer phone, email, address — encrypt if required by regulation |
| Payment data | No card numbers stored | Only method type, transaction reference — never full card data |
| Audit logs | Append-only | Soft deletes only; never modify historical entries |
| Database backups | Encrypted at rest | Backup encryption recommended |

### 4.2 Data in Transit

| Channel | Protection |
|---|---|
| Client ↔ API | HTTPS (TLS 1.2+) |
| API ↔ Database | TLS (managed by hosting provider) |
| API ↔ Object Storage | HTTPS |
| API ↔ Notification provider | HTTPS + API key authentication |

### 4.3 LocalStorage (Current — to be replaced)

The existing `localStorage` usage has no encryption. In production, all client-side storage should be:

- Session tokens: HTTP-only cookies (not localStorage)
- UI preferences: localStorage acceptable (non-sensitive)
- No customer or business data stored client-side

---

## 5. Input Validation

### 5.1 Validation Layers

| Layer | Responsibility | Tool |
|---|---|---|
| Client | UX feedback, immediate validation | Zod + React Hook Form |
| API Gateway | Request sanitization, size limits | Middleware |
| API Controller | Business rule validation | Zod schemas |
| Database | Constraint enforcement | PostgreSQL constraints, types |

### 5.2 Shared Validation Schemas

Existing Zod schemas in `src/lib/validations.ts` should be shared between frontend and backend to ensure consistency:

- Customer: fullName (2+ chars), phone (10-15 chars), optional email/address
- Order: customerId required, totalAmount positive, depositAmount ≤ totalAmount
- Payment: amount ≤ outstanding balance, valid method/type
- Measurement: customerId required, at least one measurement field populated

### 5.3 Sanitization

- SQL injection: Parameterized queries via ORM (Prisma/Drizzle) — no raw string concatenation
- XSS: Output encoding in templates; Content Security Policy headers
- File uploads: File type validation, size limits, virus scanning (future), storage outside web root

---

## 6. API Security

| Control | Implementation |
|---|---|
| Authentication | JWT in HTTP-only cookies |
| Authorization | RBAC middleware on all endpoints |
| Rate limiting | Per-IP + per-user limits |
| CORS | Configured for specific origins only |
| Request size | 10MB limit on payloads |
| Timeout | 30s request timeout |
| Headers | `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Strict-Transport-Security` |
| Error messages | Generic messages to clients; detailed logs server-side |

---

## 7. File Upload Security (Future — if customer photos approved)

| Control | Specification |
|---|---|
| Storage | Object storage (S3-compatible), bucket not publicly accessible |
| Access | Presigned URLs for time-limited access |
| Validation | File type whitelist (images only), max 5MB per file |
| Naming | Server-generated UUID filenames (no user-controlled names) |
| Scanning | Antivirus scan on upload (future enhancement) |
| CDN | Optional for image delivery |

---

## 8. Audit Logging

All security-relevant actions must be logged to the `audit_logs` table:

| Event | Logged | Fields |
|---|---|---|
| Login success/failure | Yes | user_id, ip_address, user_agent, timestamp |
| Logout | Yes | user_id, timestamp |
| Password change | Yes | user_id, timestamp |
| Data CREATE | Yes | user_id, entity_type, entity_id, new_values |
| Data UPDATE | Yes | user_id, entity_type, entity_id, old_values, new_values |
| Data DELETE (soft) | Yes | user_id, entity_type, entity_id, old_values |
| Permission denied | Yes | user_id, endpoint, ip_address, timestamp |
| Token refresh | Yes | user_id, ip_address, timestamp |

Audit logs are append-only; never modified or deleted by application code.

---

## 9. Backup and Recovery

| Aspect | Recommendation |
|---|---|
| Database backup | Daily automated backups (Point-in-Time Recovery) |
| Backup retention | 30 days minimum |
| Backup encryption | AES-256 at rest |
| Recovery test | Quarterly restore test |
| RPO (Recovery Point Objective) | 24 hours |
| RTO (Recovery Time Objective) | 4 hours |

---

## 10. Environment Variable Protection

| Variable | Sensitivity | Storage |
|---|---|---|
| `DATABASE_URL` | High | Encrypted secret manager / hosting provider env |
| `NEXTAUTH_SECRET` | High | Encrypted secret manager |
| `JWT_SECRET` | High | Encrypted secret manager |
| `ENCRYPTION_KEY` | High | Encrypted secret manager |
| `SMTP_PASSWORD` | Medium | Encrypted secret manager |
| `NEXT_PUBLIC_*` | Low | Safe for client-side exposure |

**Rule:** No secrets committed to version control. All production secrets in hosting provider's encrypted environment variables.

---

## 11. Security Checklist (Pre-Production)

| # | Control | Status | Notes |
|---|---|---|---|
| 1 | Authentication system | Not implemented | Phase 17 design only |
| 2 | Password hashing (bcrypt/argon2) | Not implemented | Phase 17 design only |
| 3 | JWT access + refresh tokens | Not implemented | Phase 17 design only |
| 4 | HTTP-only Secure cookies | Not implemented | Phase 17 design only |
| 5 | RBAC middleware | Not implemented | Phase 17 design only |
| 6 | Server-side input validation | Not implemented | Phase 17 design only |
| 7 | SQL injection prevention (ORM) | Not implemented | Phase 17 design only |
| 8 | Rate limiting | Not implemented | Phase 17 design only |
| 9 | Audit logging | Not implemented | Phase 17 design only |
| 10 | CORS configuration | Not implemented | Phase 17 design only |
| 11 | Security headers (CSP, HSTS, etc.) | Not implemented | Phase 17 design only |
| 12 | Database encryption at rest | Hosting provider | Depends on provider |
| 13 | Backup encryption | Hosting provider | Depends on provider |
| 14 | Secret management | Not implemented | Phase 17 design only |
| 15 | File upload security | N/A | Only if client approves photo support |

---

## 12. What Is NOT Implemented (Disclaimer)

The following security features are **designed but not implemented** in this phase:

- Authentication system (NextAuth.js or custom JWT)
- Role-based access control middleware
- Password hashing and secure storage
- Audit logging middleware
- Rate limiting
- Encryption of sensitive fields at rest
- File upload security
- Backup automation

These are documented for implementation in a future phase, pending client approval of the architecture and any associated requirements from Phase 16.