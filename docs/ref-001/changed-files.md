# REF-001 — Changed Files

## Backend — New Enum & Constant Files
- `backend/src/modules/auth/enums/role.enum.ts`
- `backend/src/modules/auth/constants/role-groups.constant.ts`
- `backend/src/modules/order/enums/order-status.enum.ts`
- `backend/src/modules/order/constants/order-roles.constant.ts`
- `backend/src/modules/payment/enums/payment.enum.ts`
- `backend/src/modules/payment/constants/payment-roles.constant.ts`
- `backend/src/modules/subscription/enums/subscription.enum.ts`
- `backend/src/modules/subscription/constants/subscription-roles.constant.ts`
- `backend/src/modules/inventory/enums/inventory.enum.ts`
- `backend/src/modules/inventory/constants/inventory-roles.constant.ts`
- `backend/src/modules/operations/constants/operations-roles.constant.ts`

## Backend — Refactored Middleware, Routes & Schemas
- `backend/src/middleware/auth.middleware.ts`
- `backend/src/routes/routes.config.ts`
- `backend/src/modules/device/routes/device.routes.ts`
- `backend/src/modules/audit/routes/audit.routes.ts`
- `backend/src/modules/outlet/routes/outlet.routes.ts`
- `backend/src/modules/tenant/routes/tenant.routes.ts`
- `backend/src/modules/subscription/routes/subscription.routes.ts`
- `backend/src/modules/inventory/routes/inventory.routes.ts`
- `backend/src/modules/order/routes/pos.routes.ts`
- `backend/src/modules/payment/routes/payment.routes.ts`
- `backend/src/modules/operations/operations.routes.ts`
- `backend/src/modules/platform-admin/routes/platform-admin.routes.ts`
- `backend/src/modules/inventory/schema/inventory.schema.ts`
- `backend/src/modules/subscription/schema/subscription.schema.ts`

## Frontend — Enums, RBAC & UI Visual Fixes
- `frontend/src/lib/enums/domain.enum.ts`
- `frontend/src/lib/rbac.ts`
- `frontend/src/features/menu/pages/menu-management-page.tsx`
- `frontend/src/features/payments/pages/payment-settings-page.tsx`
