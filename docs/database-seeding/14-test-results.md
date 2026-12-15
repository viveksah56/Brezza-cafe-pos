# Test Results (`BREZZA-SEED-001`)

| Check | Command | Result |
|---|---|---|
| Backend Typecheck | `cd backend && npm run typecheck` | **PASS** (`0` errors) |
| Full Seed (Idempotent Repeat) | `cd backend && npm run db:seed:full` | **PASS** (`50.53s`) |
| Dynamic Table & Reconciliation Audit | `cd backend && npm run db:seed:verify` | **PASS** (`99` tables audited, `0` below target, `reconciled: true`) |
| Seed Verification Test Suite | `cd backend && npx tsx --test tests/seed/seeder.test.ts` | **PASS** (`4/4` tests passed) |
| Playwright Live Dashboard Check (against 105-tenant / 20,111-order DB) | `cd frontend && npx playwright test tests/e2e/platform-admin-master.spec.ts tests/e2e/fe-integration.spec.ts --project=chromium --workers=1` | **4/5 PASS** (`Setup`, `POS Terminal`, `Platform Admin`, and `Platform Admin Master` with 0 axe violations passed; `Menu 86 toggle` timed out waiting for `"Masala Chiya"` on page 1 of `/menu` because `brezza-demo-cafe` now has 155+ paginated menu items — use `db:seed:clean -- --confirm` + `db:seed:e2e` for isolated E2E runs) |
