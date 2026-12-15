# 03 — Role & Permission Results

- **Multi-Context Browser RBAC (`cafe-operating-day.spec.ts`):** Independent Waiter context (`waiter@gmail.com`) loads `/pos/tables` cleanly and is redirected/blocked from `/admin`.
- **Seeded Role Matrix (Playwright Chromium + PostgreSQL Integration):** `platform_admin`, `owner`, `branch_manager`, `cashier`, `barista`, `waiter`, and `accountant` all verified for allowed routes and blocked unauthorized endpoints (`401`/`403`).
- **Self-Approval Prevention & Approval Limits:** Verified in `manager-master.test.ts` (**3/3 PASS**).
- **Tenant Isolation:** `89/89` `FORCE ROW LEVEL SECURITY` tables verified under `chiyapos_runtime` (`phase1-foundation.test.ts` — **4/4 PASS**).
