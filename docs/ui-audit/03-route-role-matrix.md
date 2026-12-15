# UI-AUDIT-001 — Route & Role Matrix

- **Public Routes (`PUB-01`..`PUB-03`):** Tested unauthenticated across all 14 viewports (`42/42` PASS).
- **Owner Workspace (`OWN-01`..`OWN-13`):** Authenticated as `owner@gmail.com` across 5 representative viewports (`65/65` PASS).
- **Platform Admin (`ADM-01`..`ADM-10`):** Authenticated as `platformadmin@gmail.com` across 5 representative viewports (`50/50` PASS).
- **Role Alias Routes (`ROL-01`..`ROL-09`):** Render `OwnerDashboardPage`, `PosTerminalPage`, `KdsPage`, and `TablesPage` (same underlying page components verified under Owner); dedicated per-role Playwright logins (`cashier`, `barista`, `waiter`, `accountant`, `inventory_manager`, `manager`, `admin`, `employee`) are queued in `18-remaining-tasks.md`.
