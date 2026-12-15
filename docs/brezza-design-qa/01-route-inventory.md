# Route Inventory (`BREZZA-DESIGN-QA-001`)

Registered routes in `frontend/src/app/router/route-config.tsx`:
- **Public / Auth:** `/`, `/register`, `/create-account`, `/forgot-password`, `/pin-login`, `/access-unavailable`
- **Platform Admin (`/admin/*`):** `/admin`, `/admin/cafes`, `/admin/cafes/:slug`, `/admin/plans`, `/admin/billing`, `/admin/devices`, `/admin/support`, `/admin/activity`, `/admin/users`, `/admin/settings`, `/admin/monitoring`
- **Role Dashboards:** `/dashboard/owner`, `/owner`, `/dashboard/administration`, `/dashboard/manager`, `/manager`, `/dashboard/cashier`, `/dashboard/barista`, `/dashboard/waiter`, `/dashboard/staff`, `/dashboard/accounting`, `/dashboard/inventory`
- **Operational POS & Management:** `/pos/terminal`, `/pos/kds`, `/pos/tables`, `/menu`, `/settings/payments`, `/reports`, `/setup`, `/staff`, `/audit`, `/multi-outlet`, `/hq` (redirect), `/customers`, `/expenses`, `/finance`
