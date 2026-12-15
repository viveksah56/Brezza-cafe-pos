# FINAL-WORKFLOW-001 — Remaining Tasks, External Blockers & Deferred Scope (`33-remaining-tasks.md`, `34-external-blockers.md`, `35-deferred-features.md`)

## Remaining Implementation / Infra Tasks
1. Add `Dockerfile` / `docker-compose.yml` for reproducible containerized staging deployment.
2. Run `k6` load/concurrency suite (`5–100` VUs, 200-outlet / 50k-orders-per-day capacity target) in an environment with `k6` installed.
3. Implement `PLAT-022` (Promotions), `PLAT-028` (Announcements UI), and `PLAT-029` (Dynamic email provider UI) if prioritized for commercial launch.
4. Implement `OWNER-018` / `OWNER-019` (dedicated Expenses ledger & full P&L accounting schema) if required beyond current cash/expense overview.
5. Configure Sentry DSN, PII scrubbing, and Sentry MCP for staging/production observability.

## External Blockers
- Production hosting, managed PostgreSQL, domain, DNS, and TLS certificates.
- Live Khalti, eSewa, Fonepay, and NEPALPAY merchant credentials (Platform & Tenant).
- Production SMTP / transactional email delivery provider credentials.
- Physical 58mm/80mm thermal printer hardware verification.
- Staging database backup/restore drill using privileged backup role.
- Legal, tax, commercial pricing, and pilot café sign-off.

## Deferred Scope
- Flutter Android/iOS native apps, app signing, and native mobile printing.
- IRD/CBMS technical integration.
