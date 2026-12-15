# UI-STANDARD-FINAL-001 — Changed Files

- `frontend/src/components/shared/saas/data-table.tsx` (added `onRowClick` & `getRowClassName`)
- `frontend/src/features/hq/pages/hq-command-page.tsx` (migrated Outlet Performance & Menu Overrides tables to `DataTable` + `TableActionButton`)
- `frontend/src/features/inventory/components/inventory-panels.tsx` (migrated Ingredients & Stock Movements tables to `DataTable`)
- `frontend/src/features/menu/pages/menu-management-page.tsx` (migrated Menu Catalog table to `DataTable`)
- `frontend/src/features/staff/components/login-device-access-log.tsx` (migrated Login & Device Access Log table to `DataTable`)
- `frontend/src/features/staff/pages/staff-roles-page.tsx` (migrated Staff Directory table to `DataTable` + `TableActionButton`)
- `frontend/tests/responsive/role-logins.spec.ts` (added dedicated role-login Playwright tests)
- `frontend/public/brand/gateways/{khalti,esewa,fonepay,nepalpay}.svg` + `frontend/src/components/shared/payments/payment-gateway-logo.tsx`
- `frontend/src/features/payments/components/checkout-payment-dialog.tsx` & `payment-settings-page.tsx` (gateway logos)
- `.agents/rules/shadcn-ui-rule.md` (persisted root `ui/*` rule & payment gateway logo rule)
