# PHASE 17 — Final Production Readiness, Stress Testing, Scalability & Security Report

- **Date:** 2026-12-14 (Asia/Kathmandu)
- **Workspace:** `/Users/bibeksah/Documents/bibek-project/brezza-cafe-pos`
- **Host Measured:** macOS, Apple M4 (`10` CPUs), `16.0 GB` RAM, Node.js `v26.12.1`, PostgreSQL `18.6`, Playwright `1.65.2`.
- **Canonical Prior Docs Reconciled:** `docs/final-qualification/00-executive-summary.md`, `docs/production-qualification/*`, `docs/runbooks/*`.

---

## 1. Real Code & Infrastructure Fixes Implemented in Phase 17

| Task ID | Priority | Category | Fix Implemented | Verified Result |
|---|---|---|---|---|
| **SEC-001** (`POST-006`) | **P0** | Security / Dependencies | Replaced `exceljs@4.4.0` (which carried 8 transitive vulns: `unzipper` Zip Slip `high`, `archiver`, `glob`, `rimraf`, `uuid`) with a zero-dependency native OOXML `.xlsx` writer (`node:zlib` DEFLATE + CRC32 + frozen pane + formula sanitization) in `backend/src/documents/excel/excel.factory.ts` and removed `exceljs` (`-168` packages). | `cd backend && npm audit --omit=dev` → **0 vulnerabilities** (down from 8); `document-export.test.ts` (including 1,000-row XLSX & formula neutralization) **PASS in 97ms**. |
| **DB-001** | **P0** | PostgreSQL Optimization | Audited live 100k-row multi-tenant database with `EXPLAIN (ANALYZE, BUFFERS)`. Found `public.payments` (`18,011` rows) doing full `Seq Scan` + `top-N heapsort` (`4.694ms`, `533` buffers). Added additive composite index migration `20261214000000_phase17_performance_indexes` on `payments(tenant_id, created_at)`, `payments(tenant_id, settled_at)`, `stock_movements(tenant_id, posted_at)`, and `kitchen_tickets(tenant_id, outlet_id, status, created_at)`. | `payments` query dropped from **`4.694ms` (`533` buffers) → `0.336ms` (`26` buffers)** (**14.0x faster / -92.8% latency**, `-95.1%` buffer reads). |
| **CON-001** | **P0** | Concurrency & Locking | Fixed **4 real concurrency race conditions** discovered under parallel requests: (1) `ensureTenantSubscriptionInTx` lazy subscription provisioning race (`SELECT "tenantId" ... FOR UPDATE`), (2) `recordOpeningStock` duplicate opening balance race (`SELECT ingredient_id ... FOR UPDATE`), (3) `receivePurchaseOrder` concurrent GRN over-receiving race (`SELECT po_id ... FOR UPDATE`), and (4) `recordWaste` concurrent idempotency replay race (`SELECT ingredient_id ... FOR UPDATE`). | `inventory-concurrency.test.ts` → **2/2 PASS** (`0` failures: opening stock `[201, 409]`, GRN `[201, 422 OVER_RECEIPT_REJECTED]`, duplicate waste `[201, 201]` with single ledger deduction). |
| **FE-001** | **P1** | UI / Responsive | Updated `Item Editor & Pricing` sheet (`menu-management-page.tsx`) and 7 sibling detail/editor right-side sheets (`customers-udharo-page`, `multi-outlet-page`, `staff-roles-page`, `inventory-dashboard-page`, `inventory-panels`, `subscription-sheet`, `device-details-sheet`) to responsive `w-full sm:w-[60vw] md:w-[50vw] lg:w-[45vw] xl:w-[40vw]`. | Lint **0 errors**, Vite build **PASS**, `138/138` WCAG AAA contrast **PASS**, live `/menu` sheet verified. |

---

## 2. Final Capacity & Before-vs-After Benchmark Report (§33)

**Dataset Size Verified:** `105` tenants, `187` outlets, `20,267` `cafe_orders`, `60,304` `order_items`, `18,011` `payments`, `19,928` `stock_movements`, `14,612` `kitchen_tickets`, `8,233` `loyalty_ledger_entries`, `99,859` `audit_logs`, `89` `FORCE ROW LEVEL SECURITY` tables.

| Metric | Before | After | Improvement | Target | Status |
|---|---:|---:|---:|---:|---|
| **Backend Prod Vulns (`npm audit`)** | 8 (2 high, 6 mod) | **0** | **-100%** (-168 pkgs) | 0 critical/high | **PASS** |
| **DB Query (`payments` tenant feed)** | `4.694 ms` (Seq Scan, 533 bufs) | **`0.336 ms`** (Idx Scan, 26 bufs) | **14.0x faster (-92.8%)** | Index Scan | **PASS** |
| **Auth Login (`POST /auth/login`)** | — | **`94.62 ms`** (Argon2id + JWT) | — | ≤ 500ms | **PASS** |
| **Common Read API p95 (`outlets`, `customers`, `finance`)** | — | **`10.83–14.47 ms`** | — | ≤ 200ms | **PASS** |
| **Search / Orders List p95 (`53.2 KB`)** | — | **`22.14 ms`** | — | ≤ 300ms | **PASS** |
| **Dashboard Summary p95** | — | **`35.23 ms`** | — | ≤ 500ms | **PASS** |
| **Load Test (`50c`, 500 reqs)** | — | **`1,073.6 RPS`**, p95 **`57.14 ms`**, `0%` err | — | < 0.1% err | **PASS** |
| **Stress Test (`100c`, 600 reqs)** | — | **`1,111.2 RPS`**, p95 **`105.05 ms`**, `0%` err | — | Measured | **PASS** |
| **Stress Test (`200c`, 800 reqs)** | — | **`1,117.3 RPS`**, p95 **`224.46 ms`**, `0%` err | — | Max verified conc | **PASS** |
| **Spike & Recovery (`10c → 150c → 10c`)** | Pre: `10.41 ms` | Peak: `140.04 ms` / Rec: **`10.83 ms`** | `+0.42 ms` delta, `0%` err | Full recovery | **PASS** |
| **20s Sustained Soak (`20c`, `19,175` reqs)** | — | **`958.0 RPS`**, p95 **`30.41 ms`**, `0%` err | `0` leaked PG conns (`20/20` idle), `466 MB` RSS | No leaks | **PASS** |
| **Concurrent Inventory / GRN / Waste** | 2/2 FAIL (4 races) | **2/2 PASS** | **100% race elimination** | 0 lost updates | **PASS** |
| **Frontend Contrast (Light + Dark)** | — | **138/138 PASS** (WCAG AAA) | — | WCAG 2.2 AA | **PASS** |

### Bottlenecks & Scalability Notes
- **First Measured Saturation Point:** Single Node.js API process saturates at **~1,117 RPS** across mixed authenticated reads (`DATABASE_POOL_MAX=20`, `p95` rises smoothly from `57ms` @ 50c → `105ms` @ 100c → `224ms` @ 200c with **0% errors** and zero dropped connections).
- **Horizontal Scaling Formula:** With PostgreSQL `max_connections = 100` (minus `15` admin/monitoring/migration reserve = `85` app slots), up to **4 stateless API replicas** at `DATABASE_POOL_MAX=20` can run directly without PgBouncer (~3,500–4,000+ aggregate RPS), and PgBouncer transaction pooling is recommended beyond 4 replicas.
- **Deferred Long-Duration Tests:** Multi-hour soak testing and `k6` distributed `500–2,500` concurrent-user runs against a hosted staging cluster remain blocked on staging infrastructure provisioning (`docker` and `k6` are not installed locally).

---

## 3. Release Gates & Final Recommendation (§32)

| Release Scope | Decision | Rationale |
|---|---|---|
| **Local Development & Integrated App** | **GO** | Zero CVEs (FE + BE), 4 concurrency races fixed, 14x DB index speedup verified, 19,175-request soak `0%` error, 138/138 contrast, all unit/integration/E2E suites passing. |
| **Staging Deployment** | **NO_GO** | Hosting server, Docker runtime, DNS/TLS, and CI deploy secrets not yet provisioned. |
| **Controlled Pilot Café** | **NO_GO** | Blocked on hosted pilot infra + TLS, target-env restore drill, physical 58mm/80mm printer test, legal/IRD review, and pilot café consent. |
| **Full Commercial / Digital Payments** | **NO_GO** | Blocked on live Khalti/eSewa/Fonepay/NEPALPAY merchant keys, managed PostgreSQL 18 PITR, multi-hour staging `k6` soak, production email, and legal/NRB approval. |
