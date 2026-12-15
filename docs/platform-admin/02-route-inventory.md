# BREZZA-PLATFORM-ADMIN-MASTER-002 — Route Inventory (`02-route-inventory.md`)

Verified directly against [route-config.tsx](file:///Users/bibeksah/Documents/bibek-project/cafe-pos/frontend/src/app/router/route-config.tsx#L126-L222) and [navigation.ts](file:///Users/bibeksah/Documents/bibek-project/cafe-pos/frontend/src/app/config/navigation.ts).

## 1. Implemented Platform Admin Routes (`12` routes)

| # | Route | Page Component | Sidebar Group | Status |
|---|---|---|---|---|
| 1 | `/admin` | `PlatformOverviewPage` | Overview | `COMPLETED` |
| 2 | `/admin/cafes` | `CafesSubscriptionsPage` | Business Management | `COMPLETED` |
| 3 | `/admin/cafes/:slug` | `CafeDetailPage` | Detail (from Cafés) | `COMPLETED` |
| 4 | `/admin/devices` | `DevicesSyncPage` | Business Management | `COMPLETED` |
| 5 | `/admin/plans` | `PlansFeaturesPage` | SaaS Management | `COMPLETED` |
| 6 | `/admin/billing` | `SaasBillingPage` | SaaS Management | `COMPLETED` |
| 7 | `/admin/billing/invoices/:invoiceId` | `SaasInvoiceDetailPage` | Detail (from Billing) | `COMPLETED` |
| 8 | `/admin/support` | `SupportPage` | Operations | `COMPLETED` |
| 9 | `/admin/monitoring` | `MonitoringPage` | Operations | `COMPLETED` |
| 10 | `/admin/activity` | `AdminActivityPage` | Governance & Settings | `COMPLETED` |
| 11 | `/admin/users` | `AdminUsersPage` | Governance & Settings | `COMPLETED` |
| 12 | `/admin/settings` | `PlatformSettingsPage` | Governance & Settings | `COMPLETED` |

## 2. Requested Sub-Routes Consolidated or Missing (`PARTIAL` / `MISSING`)
- `/admin/features` / `/admin/feature-flags` — Feature Registry and tenant feature overrides are implemented inside `/admin/plans` (`Feature Registry` tab) and `/admin/cafes/:slug` (`SubscriptionSheet`) rather than a dedicated standalone route (`PARTIAL`).
- `/admin/subscriptions` — Tenant subscription assignment, status, and overrides are implemented inside `/admin/cafes`, `/admin/cafes/:slug`, and `/admin/billing` (`Café Accounts & Renewals` tab) (`PARTIAL`).
- `/admin/outlets` / `/admin/users/owners` / `/admin/users/cafe-staff` / `/admin/roles` — Outlet monitoring is scoped per café on `/admin/cafes/:slug`; platform staff management is on `/admin/users` (`platform_admin` role); granular multi-role platform sub-roles (`Billing Admin`, `Support Agent`, `Auditor`) and standalone cross-tenant owner/staff directories are `MISSING`.
- `/admin/promotions`, `/admin/announcements`, `/admin/email` — Promotions, announcements UI, and dynamic SMTP/email provider UI remain `MISSING` / future scope.
