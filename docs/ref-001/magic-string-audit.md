# REF-001 — Magic String Audit

## Summary of Audited & Eliminated Raw Strings

1. **Route-Level `requireRoles("...")` Hardcoded Role Arrays**
   - Eliminated across:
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
   - Verified via `grep -rn 'requireRoles("' backend/src`: **0 remaining raw string `requireRoles(...)` calls**.

2. **Zod Validation Schemas**
   - `backend/src/modules/inventory/schema/inventory.schema.ts`: Replaced raw `z.enum([...])` for `UnitDimension`, `BaseUnit`, and `WasteKind` with `z.nativeEnum(...)`.
   - `backend/src/modules/subscription/schema/subscription.schema.ts`: Replaced raw `z.enum([...])` for `BillingInterval`, `PricingBasis`, and `SupportAccessScope` with `z.nativeEnum(...)`.

3. **Frontend Role Normalization & Routing**
   - `frontend/src/lib/rbac.ts`: Replaced raw role strings in `normalizeClientRole` and `getDefaultRouteForRole` with `UserRole` from `@/lib/enums/domain.enum`.
