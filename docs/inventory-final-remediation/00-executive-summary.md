# BREZZA-INVENTORY-FINAL-REMEDIATION-001 — Executive Summary

## 1. Phase 5 Regression Root Cause (`phase5-saas-inventory.test.ts` line 505)
- **Root Cause:** `RUNTIME_DB_URL` in [phase5-saas-inventory.test.ts](file:///Users/bibeksah/Documents/bibek-project/brezza-cafe-pos/backend/tests/integration/phase5-saas-inventory.test.ts) read `process.env.DATABASE_URL ?? "postgres://chiyapos_runtime:..."`. When executed with `DATABASE_URL` pointing to the superuser role (`bibeksah`), PostgreSQL bypassed RLS on `stock_movements`, returning `6` rows instead of `0`.
- **Implemented Fix:** Updated `RUNTIME_DB_URL` to use `process.env.TEST_RUNTIME_DATABASE_URL ?? "postgres://chiyapos_runtime:chiyapos_runtime_local_pw@localhost:5432/cafe_pos_phase1_test"` so the RLS isolation pool always connects as the restricted non-superuser runtime role.

## 2. Concurrency & Reconciliation Test Suite
- Added [inventory-concurrency.test.ts](file:///Users/bibeksah/Documents/bibek-project/brezza-cafe-pos/backend/tests/integration/inventory-concurrency.test.ts) covering:
  - Concurrent duplicate `POST /api/v1/inventory/opening-stock` (`[201, 409]`).
  - Concurrent partial `POST /api/v1/inventory/purchase-orders/:id/receipts` competing for remaining PO quantity (`FOR UPDATE` prevents over-receiving).
  - Concurrent duplicate `POST /api/v1/inventory/waste` with identical `idempotencyKey`.
  - Authoritative ledger reconciliation (`SUM(stock_movements.quantity_delta_milli) === stock_balances.on_hand_milli`).

## 3. Execution Status & Blockers
- **Workspace CWD Blocker:** `run_command` in the current agent session is pinned to the old `/Users/bibeksah/Documents/bibek-project/cafe-pos` path, which was renamed to `/Users/bibeksah/Documents/bibek-project/brezza-cafe-pos`. Therefore, the new `phase5-saas-inventory.test.ts` edit and `inventory-concurrency.test.ts` have **not yet been executed** (`IMPLEMENTED_UNTESTED`).
- **EXT-001:** `flutter` / `dart` CLI is not installed on the host.
