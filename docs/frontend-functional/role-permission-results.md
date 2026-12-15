# BREZZA-FRONTEND-FUNCTIONAL-001 — Role & Permission Verification

All role-specific Playwright suites and live RBAC API checks passed:
- **Unauthenticated Access:** `GET /api/v1/orders` rejected with `HTTP 401`.
- **Owner → Platform Admin Block:** `GET /api/v1/admin/tenants` as `owner@gmail.com` rejected with `HTTP 403`.
- **Seeded Role Suites (Chromium — 100% PASS):**
  - `platform_admin`: Loads `/admin`, `/admin/cafes`, `/admin/plans`, `/admin/monitoring`.
  - `owner` / `admin`: Loads `/owner`, `/dashboard/administration`; blocked from `/admin`.
  - `branch_manager` / `manager`: Loads `/dashboard/manager`, `/manager/operations`, `/manager/approvals`; blocked from `/admin`.
  - `cashier`: Loads `/dashboard/cashier`, `/cashier`, `/pos/terminal`; blocked from `/staff`.
  - `barista` / `kitchen`: Loads `/dashboard/barista`, `/kds`; blocked from `/staff`.
  - `waiter`: Loads `/waiter`, `/pos/tables` with mobile bottom nav; blocked from `/staff`.
  - `accountant`: Loads `/finance`, `/expenses`, `/reports`, `/audit`.
- **Tenant Isolation:** PostgreSQL `FORCE ROW LEVEL SECURITY` (`chiyapos_runtime`) remains active and unmodified.
