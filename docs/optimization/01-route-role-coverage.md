# OPT-001 — Route & Role Coverage

All routes in `frontend/src/app/router/route-config.tsx` are wrapped in `RoleRouteGuard` with lazy-loaded page chunks:
- Public: `/`, `/pin-login`, `/access-unavailable`
- Platform Admin (`platform_admin`): `/admin`, `/admin/cafes`, `/admin/cafes/:slug`, `/admin/plans`, `/admin/billing`, `/admin/devices`, `/admin/support`, `/admin/activity`, `/admin/users`, `/admin/settings`
- Café Operations: `/dashboard/owner`, `/dashboard/administration`, `/dashboard/manager`, `/dashboard/cashier`, `/dashboard/barista`, `/dashboard/waiter`, `/dashboard/staff`, `/dashboard/accounting`, `/dashboard/inventory`, `/pos/terminal`, `/pos/kds`, `/pos/tables`
- Owner & Management Controls: `/menu`, `/settings/payments`, `/reports`, `/setup`, `/staff`, `/audit`, `/hq`, `/customers`
