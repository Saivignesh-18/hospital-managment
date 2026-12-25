# Life Care — Production & Security Guide

This covers what was added for production-readiness and the operational steps to run safely.

## Error tracking (Sentry)
- Backend initialises Sentry only when `SENTRY_DSN` is set (`backend/src/config/sentry.ts`).
- 5xx errors in the central error handler, plus `unhandledRejection` / `uncaughtException`, are reported.
- To enable: create a Sentry project, set `SENTRY_DSN=...` in the backend env. Leave empty to disable.

## Centralized / access logs
- Every request is logged as structured JSON (method, path, status, duration, requestId, userId, tenantId) via the logging middleware. Secrets are redacted by the logger.
- Ship container stdout to your platform's log aggregator (CloudWatch, Loki, Datadog). No code change needed — it already prints JSON lines.
- **Audit trail**: security/business events (login, failed login, patient/appointment/billing changes, password reset, role usage) are written to the `AuditLog` table and viewable by admins at `GET /api/v1/audit` (requires `audit:read`).

## Redis (required in production)
Redis powers rate limiting (login brute-force protection), caching, BullMQ queues and webhook delivery. It is **off by default** (`REDIS_ENABLED=false`). For production set `REDIS_ENABLED=true` and point `REDIS_URL` at one of:
- **Valkey** (fully open-source BSD Redis fork) or **Redis**, self-hosted via Docker (`valkey/valkey` or `redis:7-alpine`) — free.
- Managed: **Redis Cloud** (free 30 MB) or **Upstash** (serverless free tier).

## Database
- Use a **managed PostgreSQL** (RDS/Neon/Supabase) with a strong password and TLS.
- Use **migrations** in production: `npx prisma migrate deploy` (generate a baseline with `prisma migrate dev --name init` in a dev DB first). Do **not** run `prisma db push` or the seed on every boot in prod.

### Backups
- Managed Postgres: enable **automated backups + point-in-time recovery (PITR)**.
- Self-hosted: schedule `pg_dump` (example cron, daily, 14-day retention):
  ```bash
  0 2 * * * pg_dump "$DATABASE_URL" | gzip > /backups/lifecare-$(date +\%F).sql.gz
  find /backups -name 'lifecare-*.sql.gz' -mtime +14 -delete
  ```
- Test restores regularly.

## Object storage (documents)
- Set `STORAGE_ENDPOINT` (optional for S3), `STORAGE_REGION`, `STORAGE_BUCKET`, `STORAGE_ACCESS_KEY`, `STORAGE_SECRET_KEY`.
- When configured, `POST /documents` returns a **presigned PUT URL** and `GET /documents/:id/download` returns a **presigned GET URL** (works with AWS S3, MinIO, Cloudflare R2). Metadata always stays in Postgres.

## Password reset
- `POST /auth/forgot-password` issues a signed, 30-minute reset token and emails a link (`APP_URL/reset-password?token=...`). In dev the link is logged. Swap the worker's simulated email sender for SES/SMTP in production.
- `POST /auth/reset-password` verifies the token, updates the password, and revokes all active sessions.
- Frontend page: `/reset-password`.

## HIPAA-grade handling checklist
- [x] Tenant isolation + RBAC + patient resource-ownership (covered by `npm run test:api`).
- [x] Audit logging of access/changes, viewable by admins.
- [x] Secrets via env/secret manager (never commit `.env`); strong JWT/webhook secrets.
- [ ] Encryption in transit (HTTPS/TLS at the proxy) and at rest (managed DB/storage encryption).
- [ ] Signed BAAs with cloud providers; least-privilege IAM.
- [ ] Log retention policy + access reviews; alerting on failed logins / 5xx.
- [ ] 2FA for staff logins (not yet implemented — see "Deferred").

## CI
`.github/workflows/ci.yml` runs on push/PR: typecheck + build (backend & frontend), then spins a Postgres service and runs `npm run test:api` (auth/RBAC/tenant/ownership) and `npm run smoke` (all endpoints). Make these checks required on the main branch.

## Deferred (needs dedicated work)
- **2FA/TOTP** for staff logins (requires per-user secret, enrollment QR, verify step).
- Real email provider wiring (SES/SMTP) for reset + notifications.
- Frontend Sentry + web-vitals.
