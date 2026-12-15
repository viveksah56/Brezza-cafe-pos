# FINAL-WORKFLOW-001 — Test Results (`31-test-results.md`)

## 1. Backend Regression Suite (Latest Run)
`cd backend && npx tsx --test tests/unit/pagination.test.ts tests/unit/search.test.ts && npm run test:phase1 && npm run test:phase2 && npm run test:phase3 && npm run test:phase5 && npm run test:phase6 && npm run test:phase7`
- **Result:** `33/33` passed (`exit 0`) — Unit `6/6`, Phase 1 `4/4`, Phase 2 `6/6`, Phase 3 `3/3`, Phase 5 `3/3`, Phase 6 `3/3`, Phase 7 `8/8`.

## 2. Frontend Static Checks (After Final Edit)
- `cd frontend && npm run lint && npm run build` — **PASSED** (`0` eslint errors/warnings, `tsc -b` clean, Vite built in `333ms`).

## 3. Playwright Chromium E2E Suite
- **Full Chromium Run (prior to final `TabsList` wrap fix):** `24/25` passed (`4.9m`), `1` failed (`Platform Admin routes across representative viewports` due to `/admin/plans @ small-mobile` overflow).
- **Targeted Re-Run (after final `TabsList` wrap fix):** `cd frontend && npx playwright test --project=chromium tests/responsive/all-routes.spec.ts -g "Platform Admin routes"` — **PASSED** (`1/1`, `1.5m`, `exit 0`).

## 4. Database & Dependency Security Checks
- **PostgreSQL `EXPLAIN (ANALYZE, BUFFERS)` (`plans`):** Planning `0.666 ms`, Execution `0.106 ms`, Buffers `shared hit=4`.
- **`pg_dump` under `chiyapos_runtime`:** Blocked by `FORCE ROW LEVEL SECURITY` on `audit_alerts` (confirms runtime RLS cannot be bypassed by app role).
- **`npm audit --omit=dev`:** `0` vulnerabilities in both `backend` and `frontend`.
- **Source secret scan:** `0` live private keys / `sk_live` / `pk_live` tokens in `backend/src` or `frontend/src`.
