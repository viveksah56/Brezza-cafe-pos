# ChiyaPOS Phase 7 — Changed & Added Files

## Modified Files
- `frontend/src/features/pos/components/order-history-drawer.tsx` — Fixed responsive width (`sm:max-w-4xl`), grid `min-w-0`, order number truncation, and `gap-3`/`shrink-0` spacing for order type & `NPR` totals.
- `backend/src/lib/dbConnect.ts` — Added `checkDbReadiness(timeoutMs)` with timeout guard.
- `backend/src/config/env.ts` — Added `APP_VERSION`, `SHUTDOWN_TIMEOUT_MS`, and `FEATURE_*` flags with Zod validation.
- `backend/src/routes/health.routes.ts` — Added `GET /api/v1/health/ready`, `markServerShuttingDown()`, and uptime/version metadata.
- `backend/src/server.ts` — Implemented graceful `SIGTERM`/`SIGINT` HTTP + Prisma shutdown draining.
- `backend/package.json` — Added `test:phase7` script.

## New Files
- `backend/Dockerfile`, `frontend/Dockerfile`, `.dockerignore`, `compose.production.yml`
- `infra/nginx/default.conf`
- `backend/.env.production.example`, `frontend/.env.production.example`
- `.github/workflows/ci.yml`
- `infra/backup/backup-postgres.sh`, `infra/backup/restore-drill.sh`
- `backend/tests/integration/phase7-production-readiness.test.ts`
- `docs/phase-7/*` (24 Phase 7 qualification & runbook artifacts)
