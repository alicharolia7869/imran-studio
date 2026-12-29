# Database Backup Guide

## Overview

Imran Studio uses a SQLite database stored locally at `prisma/dev.db`. The database is initialized automatically on first application startup with default tables, seed data, and configuration.

## Database Location

```
prisma/dev.db
```

The database file is created automatically by the application on first run via `initDatabaseSqlite()`. No manual migration is required.

## Backup Procedure

### Manual Backup (Recommended)

To create a backup, copy the SQLite database file:

**Windows (PowerShell):**
```powershell
Copy-Item "prisma/dev.db" "prisma/dev.db.backup-$(Get-Date -Format 'yyyyMMdd-HHmmss')"
```

**Linux/macOS (Bash):**
```bash
cp prisma/dev.db "prisma/dev.db.backup-$(date +%Y%m%d-%H%M%S)"
```

### Automated Backup

Set up a scheduled task (cron on Linux, Task Scheduler on Windows) to copy the database file daily to a secure location:

**Example cron (Linux):**
```bash
# Daily backup at 2 AM
0 2 * * * cp /path/to/imran-studio/prisma/dev.db /path/to/backups/dev.db.$(date +\%Y\%m\%d)
```

## Restore Procedure

To restore from a backup:

1. Stop the application server.
2. Copy the backup file over the current database:
   ```bash
   cp prisma/dev.db.backup-YYYYMMDD-HHMMSS prisma/dev.db
   ```
3. Restart the application server.

## What Is Stored

The database contains:

- **Users** — Admin and staff accounts with hashed passwords
- **Customers** — Customer profiles and contact information
- **Measurements** — Customer body measurements for tailoring
- **Orders** — Stitching orders with status, garment type, pricing
- **Order Items** — Individual garment items within orders
- **Order Status History** — Audit trail of status changes
- **Deliveries** — Delivery scheduling and tracking
- **Payments** — Payment records (advance, partial, full)
- **Business Settings** — Studio name, contact, currency, tax rate
- **Order Tracking Access** — Customer tracking tokens (Phase 21)
- **Order Tracking Access Log** — Tracking access audit trail (Phase 21)

## What Is NOT in the Database

The following data is stored in browser localStorage (client-side, per-browser) and is NOT backed up with the database:

- WhatsApp notification settings and logs
- Customer communication preferences
- Demo/sample data used for UI demonstration

## Recovery Risks

- **Single point of failure:** The application uses a single SQLite file. If the file is corrupted or lost, all data is lost unless a backup exists.
- **No automated backups:** Backup must be configured manually or via external scheduling.
- **No point-in-time recovery:** SQLite does not support transaction log shipping. Restore recovers to the state at the time of the backup file.
- **Concurrent writes:** SQLite handles concurrent reads well but only one writer at a time. For multi-server deployments, consider migrating to PostgreSQL.

## Recommendations for Production

1. Schedule daily automated backups of `prisma/dev.db`.
2. Store backups in a separate location (cloud storage, different server).
3. Test restore procedures quarterly.
4. Set `NODE_ENV=production` in production to enable secure cookies.
5. Set a strong `AUTH_JWT_SECRET` environment variable (minimum 32 random characters).
6. Consider migrating to a managed database (PostgreSQL) if the application outgrows SQLite.
