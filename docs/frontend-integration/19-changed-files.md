# Changed Files (`FE-INTEGRATION-FINAL-001`)

## Backend
- `backend/src/seeder/users.seeder.ts` — Added seeded `BARISTA` (`barista@gmail.com`) and `WAITER` (`waiter@gmail.com`) accounts to `SEED_USERS` (`11` roles, `10` users).

## Frontend — Brand & Shared UI
- `frontend/public/brand/gateways/{khalti,esewa,fonepay,nepalpay}.svg` — Official payment gateway SVG brand logos.
- `frontend/src/components/shared/payments/payment-gateway-logo.tsx` — Shared `<PaymentGatewayLogo />` component.
- `frontend/src/features/pos/components/checkout-payment-dialog.tsx` — Integrated `<PaymentGatewayLogo />` for digital wallets.
- `frontend/src/features/settings/pages/payment-settings-page.tsx` — Integrated `<PaymentGatewayLogo />` in payment gateway settings.

## Frontend — Table Standardization (`UI-STANDARD-FINAL-001`)
- `frontend/src/features/hq/pages/hq-command-page.tsx` — Migrated 2 tables to `DataTable` + `TableActionButton` + `usePagination`.
- `frontend/src/features/inventory/components/inventory-panels.tsx` — Migrated 2 tables to `DataTable` + `TableActionButton` + `usePagination`.
- `frontend/src/features/menu/pages/menu-management-page.tsx` — Migrated menu table to `DataTable` + `TableActionButton`.
- `frontend/src/features/devices/components/login-device-access-log.tsx` — Migrated device access log table to `DataTable`.
- `frontend/src/features/staff/pages/staff-roles-page.tsx` — Migrated staff table to `DataTable` + `TableActionButton`.

## Frontend — E2E & Role Tests
- `frontend/tests/responsive/role-logins.spec.ts` — Verified all `9/9` role login scenarios (`ROL-01`–`ROL-09`).
- `frontend/tests/e2e/fe-integration.spec.ts` — Core functional & persistence E2E (`4/4`).
- `frontend/tests/e2e/deep-dialogs-and-negative.spec.ts` — Deep sub-dialog mutations, reload persistence, Escape cancel, and 401/403 negative-path verification (`3/3`).
