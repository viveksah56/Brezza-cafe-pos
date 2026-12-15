# ChiyaPOS Phase 7 — Route, Role & Tenant Matrix (`QA-001`)

- **Tenant Isolation Mechanism:** PostgreSQL Row-Level Security (`FORCE ROW LEVEL SECURITY`) keyed by `app.current_tenant_id` session variable inside tenant transaction wrappers, executed under non-superuser role `chiyapos_runtime`.
- **Verification:** `phase7-production-readiness.test.ts` (`SEC-008`) confirmed `rolsuper = false`, `rolbypassrls = false`, `relrowsecurity = true`, `relforcerowsecurity = true` on `cafe_orders`, `order_items`, `payments`, `customers`, and `ingredients`, and `0` rows returned without tenant context.

| Route Prefix | Auth Required | Role Scope | Tenant / RLS Scoped | Unauth Verification |
| :--- | :--- | :--- | :--- | :--- |
| `/api/v1/health`, `/api/v1/health/ready` | No (Public Probe) | System | No | 200 OK / 503 Draining |
| `/api/v1/auth/*` | Public (login/refresh) / Auth (me/logout) | All authenticated roles | Tenant-bound tokens | Rate-limited |
| `/api/v1/pos/*` | Yes (JWT + Outlet/Shift) | Cashier, Barista, Waiter, Manager, Owner | Yes (`FORCE RLS`) | Verified 401 `AUTH_REQUIRED` |
| `/api/v1/customers/*`, `/api/v1/loyalty/*` | Yes | Cashier, Manager, Owner | Yes (`FORCE RLS`) | Verified 401 `AUTH_REQUIRED` |
| `/api/v1/reports/*` | Yes | Manager, Owner | Yes (`FORCE RLS`) | Verified 401 `AUTH_REQUIRED` |
| `/api/v1/admin/*` | Yes | Owner, Manager | Yes (`FORCE RLS`) | Verified 401 `AUTH_REQUIRED` |
| `/api/v1/platform/*` | Yes | Platform Admin | Cross-tenant governed + Support Grants | Auth-gated |
