# ChiyaPOS Phase 7 — Remaining External & Commissioning Tasks

1. Provision hosted PostgreSQL 17, domain DNS, and TLS termination in front of `compose.production.yml` (`infra/nginx/default.conf`).
2. Supply production secrets in `backend/.env.production` (distinct >=32-char `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `MERCHANT_SECRET_KEY`, `PIN_PEPPER`, non-superuser `DATABASE_URL`).
3. Execute `infra/backup/backup-postgres.sh` + `infra/backup/restore-drill.sh` against an isolated staging PostgreSQL instance.
4. Run `k6` load tests and Playwright + axe-core CI checks against staging.
5. Complete live payment gateway sandbox-to-production webhook verification, physical 58mm/80mm thermal printer test, and pilot owner/legal sign-off.
