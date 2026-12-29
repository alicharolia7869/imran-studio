# Deployment Architecture — Imran Studio Tailoring Management System

**Phase:** 17 — Final Production Architecture (Planning & Documentation Only)  
**Status:** Deployment design document. No infrastructure created or modified in this phase.  
**Scope:** Hosting, CI/CD, environment configuration, monitoring, and backup strategy for production deployment.

---

## 1. Current Deployment State

| Aspect | Current State |
|---|---|
| Hosting | None — local development only (`npm run dev`) |
| Build | `npm run build` (Next.js 16 Turbopack) |
| CI/CD | None configured |
| Environment variables | None — no `.env` files |
| Database | `localStorage` (browser-local, not deployed) |
| Domain | None configured |
| SSL/TLS | None (localhost only) |
| Monitoring | None |
| Backups | None |

**Build verification:** `npm run build` passes successfully with all 15 routes prerendered or server-rendered.

---

## 2. Target Deployment Architecture

### 2.1 High-Level Diagram

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                              EXTERNAL USERS                                  │
└─────────────────────────────────────────────────────────────────────────────┘
                              │ HTTPS (port 443)
                              ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                      VERCEL — Frontend Hosting                               │
├─────────────────────────────────────────────────────────────────────────────┤
│  Next.js 16 App Router (Production build)                                   │
│  • Static pages: /, /dashboard, /customers, /orders, etc.                   │
│  • Dynamic routes: /customers/[id], /orders/[id], etc.                      │
│  • API Routes: /api/v1/* (optional — see backend options below)             │
│  • Edge middleware: Auth protection, CORS, security headers                 │
│  • Environment variables: NEXT_PUBLIC_API_URL, etc.                         │
└─────────────────────────────────────────────────────────────────────────────┘
                              │ HTTPS / REST / JSON
                              ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                      BACKEND API (Option A or B)                             │
├─────────────────────────────────────────────────────────────────────────────┤
│  Option A: Next.js API Routes (same Vercel project)                         │
│  Option B: Node.js/Express on separate host (Railway, Render, Fly.io)       │
│  • Authentication middleware                                                │
│  • Business logic                                                           │
│  • Database connection pool                                                 │
└─────────────────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                      DATABASE — PostgreSQL                                    │
├─────────────────────────────────────────────────────────────────────────────┤
│  Neon / Supabase / AWS RDS / DigitalOcean Managed DB                        │
│  • Connection pooling                                                       │
│  • Automated daily backups                                                  │
│  • Point-in-time recovery                                                   │
│  • SSL/TLS enforced                                                         │
└─────────────────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                  OBJECT STORAGE (S3-compatible)                              │
├─────────────────────────────────────────────────────────────────────────────┤
│  AWS S3 / Cloudflare R2 / DigitalOcean Spaces                               │
│  • Customer photos (if approved)                                            │
│  • Receipt images                                                           │
│  • Measurement sheet attachments                                            │
└─────────────────────────────────────────────────────────────────────────────┘
```

### 2.2 Hosting Options

#### Frontend — Vercel (Recommended)

| Factor | Details |
|---|---|
| Compatibility | Native Next.js 16 support |
| Deployment | `git push` → automatic deploy via Vercel Git integration |
| Preview deployments | Automatic per-PR preview URLs |
| Custom domain | Supported |
| SSL | Automatic (Let's Encrypt) |
| Edge middleware | Supported for auth protection |
| Cost | Free tier available; Pro for team features |

#### Backend Options

| Option | Platform | Pros | Cons |
|---|---|---|---|
| **A** Next.js API Routes (Vercel) | Same project | Single repo, simple deployment, no extra infrastructure | Serverless cold starts, function limits |
| **B** Node.js/Express | Railway / Render / Fly.io | Dedicated server, no cold starts, persistent connections | Extra repo or monorepo, separate deployment pipeline |

**Recommendation:** Option A (Next.js API Routes on Vercel) for MVP — minimal infrastructure, leverages existing Next.js project. Option B if API complexity grows beyond serverless limits.

#### Database

| Option | Platform | Notes |
|---|---|---|
| Neon | serverless Postgres, branching | Good Vercel integration |
| Supabase | Postgres + auth + storage | All-in-one, may overlap with custom auth |
| AWS RDS | Managed Postgres | Enterprise-grade, higher cost |
| DigitalOcean | Managed Postgres | Simple, cost-effective |

**Recommendation:** Neon or Supabase for managed PostgreSQL with free tier options.

#### Object Storage (Future — if file uploads approved)

| Option | Platform |
|---|---|
| AWS S3 | Industry standard |
| Cloudflare R2 | No egress fees |
| DigitalOcean Spaces | S3-compatible, simple |

---

## 2.3 Environment Configurations

### Environment Variables

| Variable | Environment | Sensitivity | Notes |
|---|---|---|---|
| `DATABASE_URL` | All | High | PostgreSQL connection string |
| `NEXTAUTH_SECRET` | All | High | NextAuth signing key |
| `NEXTAUTH_URL` | All | Low | Auth callback URL |
| `NEXT_PUBLIC_API_URL` | All | Low | Backend API base URL |
| `NEXT_PUBLIC_APP_URL` | All | Low | Application URL |
| `SMTP_HOST` | Production | Medium | Email server |
| `SMTP_PORT` | Production | Low | Email server port |
| `SMTP_USER` | Production | Medium | Email username |
| `SMTP_PASS` | Production | High | Email password |
| `S3_ACCESS_KEY` | Production | High | Object storage key |
| `S3_SECRET_KEY` | Production | High | Object storage secret |
| `S3_BUCKET` | Production | Low | Bucket name |
| `NEXT_PUBLIC_ENABLE_DEMO` | Dev/Staging | Low | Enable demo data endpoints |

### Environment Tiers

| Tier | Purpose | URL Pattern | Data |
|---|---|---|---|
| Development | Local development | `localhost:3000` | Seed/demo data |
| Staging | Pre-production testing | `staging.imranstudio.example.com` | Sanitized production copy |
| Production | Live system | `imranstudio.example.com` | Real customer data |

---

## 3. CI/CD Deployment Workflow

### 3.1 Pipeline (GitHub Actions Example)

```yaml
# Conceptual — not implemented
on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  build-and-deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '20'
      - run: npm ci
      - run: npm run lint
      - run: npx tsc --noEmit
      - run: npm run build
      - if: github.ref == 'refs/heads/main'
        uses: amondnet/vercel-action@v25
        with:
          vercel-token: ${{ secrets.VERCEL_TOKEN }}
          vercel-org-id: ${{ secrets.VERCEL_ORG_ID }}
          vercel-project-id: ${{ secrets.VERCEL_PROJECT_ID }}
          vercel-args: '--prod'
```

### 3.2 Deployment Steps

1. Developer pushes code to `main` branch
2. CI pipeline runs: lint, TypeScript check, build
3. On success, deploy to Vercel production
4. Vercel runs `next build` and deploys to edge network
5. Health check verifies application is responding
6. If health check fails, automatic rollback to previous deployment

### 3.3 Rollback Procedure

- Vercel maintains previous deployments
- One-click rollback via Vercel dashboard
- Database migrations are backward-compatible (additive only)
- If migration fails, application uses previous schema version

---

## 4. Monitoring & Observability

### 4.1 Application Monitoring

| Aspect | Tool (Recommended) | Notes |
|---|---|---|
| Uptime | Vercel Analytics / UptimeRobot | Free tier available |
| Errors | Vercel Error Tracking / Sentry | Frontend + API errors |
| Performance | Vercel Analytics / Web Vitals | Core Web Vitals |
| Logs | Vercel Logs / provider logs | API route logs |
| Database | Neon/Supabase dashboard | Query performance, connections |

### 4.2 Alerts (Future)

| Alert | Condition | Channel |
|---|---|---|
| Site down | HTTP 5xx or timeout | Email + SMS |
| High error rate | >5% errors in 5 min | Email |
| Database connections | >80% pool usage | Email |
| Failed backup | Backup job failed | Email |

**Status:** Monitoring setup is recommended but not implemented in this phase.

---

## 5. Backup Strategy

### 5.1 Database Backups

| Backup Type | Frequency | Retention | Method |
|---|---|---|---|
| Automated daily | Daily | 30 days | Managed database provider |
| Point-in-time recovery | Continuous | 7 days | Managed database provider |
| Manual pre-deployment | Before each deploy | 7 days | pg_dump |

### 5.2 Application Backups

| Asset | Frequency | Method |
|---|---|---|
| Code repository | Continuous | GitHub (remote) |
| Environment variables | On change | Hosting provider encrypted storage |
| Build artifacts | Per deployment | Vercel (retains last N deployments) |

### 5.3 Recovery Procedures

| Scenario | Recovery Action | RTO Target |
|---|---|---|
| Deployment failure | Rollback to previous Vercel deployment | < 15 min |
| Database corruption | Restore from PITR backup | < 4 hours |
| Data loss (user error) | Restore from daily backup | < 4 hours |
| Complete outage | Restore database + redeploy frontend | < 4 hours |

---

## 6. Domain & SSL

| Component | Recommendation |
|---|---|
| Domain registrar | Any (Namecheap, Google Domains, AWS Route53, etc.) |
| DNS management | Vercel DNS or existing provider |
| SSL certificate | Automatic via Vercel (Let's Encrypt) |
| HTTPS enforcement | Automatic redirect HTTP → HTTPS |
| Custom domain | `imranstudio.example.com` (to be configured by client) |

---

## 7. Deployment Checklist (Pre-Production)

| # | Item | Status | Notes |
|---|---|---|---|
| 1 | Production build passes (`npm run build`) | Verified | Build passes cleanly |
| 2 | TypeScript check passes (`tsc --noEmit`) | Verified | No type errors |
| 3 | Domain configured | Not done | Pending client |
| 4 | Vercel project created | Not done | Pending client |
| 5 | Database provisioned | Not done | Pending client |
| 6 | Environment variables set | Not done | Pending client |
| 7 | Auth secrets generated | Not done | Pending implementation |
| 8 | SSL certificate active | Not done | Automatic via Vercel |
| 9 | Backup schedule configured | Not done | Via database provider |
| 10 | Monitoring configured | Not done | Pending implementation |

---

## 8. Cost Estimate (Monthly, Indicative)

| Service | Tier | Estimated Cost |
|---|---|---|
| Vercel (frontend + API routes) | Pro | $20/month |
| PostgreSQL (Neon/Supabase) | Free/Scale | $0–$25/month |
| Domain registration | Standard | $1–$2/month |
| Object storage (if approved) | Free tier | $0–$10/month |
| Monitoring (Sentry) | Free tier | $0 |
| **Total (approx.)** | | **$20–$57/month** |

**Note:** Costs vary by provider, region, and usage. Free tiers may be sufficient for a small tailoring studio.

---

## 9. Migration from localStorage to Production

| Step | Action |
|---|---|
| 1 | Provision PostgreSQL database |
| 2 | Run schema migrations (create all tables) |
| 3 | Export existing `localStorage` data (JSON) |
| 4 | Import/seed data into PostgreSQL |
| 5 | Deploy frontend to Vercel |
| 6 | Configure environment variables |
| 7 | Verify all routes functional |
| 8 | Point custom domain to production |
| 9 | Disable localStorage-dependent code paths |

**Note:** Existing `localStorage` data remains on client devices until migration. No data is deleted during this phase.