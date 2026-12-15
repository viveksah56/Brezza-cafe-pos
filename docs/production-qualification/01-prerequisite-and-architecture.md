# PROD-QUALIFICATION-001 — Prerequisite Qualification, Architecture & Configuration

## 1. Prerequisite Qualification Reconciliation
Audited prior reports across `docs/phase-7/`, `docs/final-audit/`, `docs/final-workflow-qualification/`, `docs/remaining-task-audit/`, `docs/business-logic-audit/`, `docs/remediation/`, `docs/pilot/`, `docs/owner-workspace/`, and `docs/platform-admin/`.

### Defects Discovered & Remediated During This Qualification
1. **P0 Frontend Build Blocker (Resolved):** [accountant-dashboard-page.tsx](file:///Users/bibeksah/Documents/bibek-project/brezza-cafe-pos/frontend/src/features/accountant/pages/accountant-dashboard-page.tsx#L272) referenced `m?.expensesPaisa` instead of `m?.operatingExpensesPaisa`, breaking `tsc -b && vite build` and frontend Docker builds. Fixed and verified (`npm run build` passed in 364ms).
2. **Auth Refresh 422 on Cookie-Only Request (Resolved):** [auth.schema.ts](file:///Users/bibeksah/Documents/bibek-project/brezza-cafe-pos/backend/src/modules/auth/schema/auth.schema.ts#L34-L44) rejected empty-body `POST /api/v1/auth/refresh` with `422 VALIDATION_ERROR`. Fixed with `.optional().default({})`; now returns clean `401 Unauthorized`.
3. **Stale CI Unit Test (Resolved):** [pagination.test.ts](file:///Users/bibeksah/Documents/bibek-project/brezza-cafe-pos/backend/tests/unit/pagination.test.ts#L21-L30) asserted outdated 4-field metadata shape; updated to match canonical 8-field `buildPaginationMeta` output (`6/6` unit tests pass).
4. **Nginx Header-Inheritance Security Bug & Port Mismatch (Resolved):** `infra/nginx/default.conf` dropped server-level security headers inside `location /` and `location /assets/` due to Nginx `add_header` override semantics, and proxied to port `3000` while `backend/Dockerfile` and `frontend/nginx.conf` used `8000`. Unified on port `8000` with explicit security headers, CSP, `Cache-Control: no-store` on `/api/`, `/socket.io/` upgrade proxy, and `sw.js` revalidation.
5. **PostgreSQL Version Drift in Production Compose (Resolved):** `compose.production.yml` pinned `postgres:17-alpine` while CI (`ci.yml`), `docker-compose.yml`, and local dev use `postgres:18-alpine`. Aligned to `postgres:18-alpine`.

## 2. Production Architecture & Capacity
- **Stack Preserved:** React 19 + Vite + TypeScript + Tailwind CSS v4 + shadcn/ui + TanStack Query + Dexie/IndexedDB; Node.js + Express 5 + Modular Monolithic MVC + Prisma 7 + PostgreSQL 18 with `FORCE ROW LEVEL SECURITY` (`chiyapos_runtime`).
- **Redis & Separate Worker Process (`PROD-009`):** Not required by the current codebase (rate limiting uses durable PostgreSQL `public.rate_limit_buckets`; no Redis client or BullMQ worker exists). Per §19, Redis was not artificially introduced.
- **Database Connection Pool Budget (`PROD-008`):**
  - Default per API instance: `DATABASE_POOL_MAX=20`, `DATABASE_CONNECT_TIMEOUT_MS=5000`, `DATABASE_IDLE_TIMEOUT_MS=30000`, `DATABASE_STATEMENT_TIMEOUT_MS=15000` (enforced in [dbConnect.ts](file:///Users/bibeksah/Documents/bibek-project/brezza-cafe-pos/backend/src/lib/dbConnect.ts#L9-L15)).
  - Example 2-instance commercial deployment: `2 × 20 (API) + 2 (migrations) + 2 (monitoring/backup) + 6 (admin reserve) = 50` connections (fits comfortably inside standard 100-connection managed PostgreSQL tiers).
- **Single-Server Pilot vs Commercial HA:** `compose.production.yml` is suitable for a controlled single-server pilot only (not HA). Commercial launch should use independently managed PostgreSQL 18 with automated PITR and off-host encrypted backups.

## 3. Environment & Secrets Validation (`PROD-003`, `PROD-004`)
- Centralized Zod validation in [env.ts](file:///Users/bibeksah/Documents/bibek-project/brezza-cafe-pos/backend/src/config/env.ts) rejects in `NODE_ENV=production`:
  - `JWT_ACCESS_SECRET` or `JWT_REFRESH_SECRET` < 32 chars, or identical values.
  - Missing `MERCHANT_SECRET_KEY` (< 32 chars).
  - Wildcard `*` in `CORS_ORIGIN`.
  - `ALLOW_UNSAFE_LOCAL_PRICING=true` or `ALLOW_UNVERIFIED_DIGITAL_SETTLEMENT=true`.
  - Default/placeholder DB passwords (`chiyapos_runtime_local_pw`, `postgres_ci_password`, `changeme`).
- Environment templates created: [.env.production.example](file:///Users/bibeksah/Documents/bibek-project/brezza-cafe-pos/.env.production.example), [.env.staging.example](file:///Users/bibeksah/Documents/bibek-project/brezza-cafe-pos/.env.staging.example), [backend/.env.example](file:///Users/bibeksah/Documents/bibek-project/brezza-cafe-pos/backend/.env.example).
- `.gitignore` excludes all `.env` / `.env.*` while allowing `*.example` templates.
