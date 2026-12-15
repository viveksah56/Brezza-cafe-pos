# REF-001 — Prisma Compatibility Report

- **Zero DB Schema Changes:** No Prisma enum values or column types were modified or renamed; all persisted lowercase string values remain 100% intact.
- **Canonical Prisma Re-exports:**
  - `auth`: `UserRole`
  - `order`: `OrderStatus`, `OrderType`, `PosPaymentMethod`, `TableStatus`
  - `payment`: `GatewayProvider`, `PaymentIntentStatus`, `PaymentJobStatus`, `RefundStatus`
  - `subscription`: `BillingInterval`, `PlanVersionStatus`, `PricingBasis`, `SubscriptionLifecycleStatus`, `SupportAccessScope`
  - `inventory`: `BaseUnit`, `InventoryAlertStatus`, `PurchaseOrderStatus`, `RecipeVersionStatus`, `StockMovementType`, `StockTransferStatus`, `UnitDimension`, `WasteKind`
- **Zod Compatibility:** `z.nativeEnum(...)` binds directly to Prisma-generated enums in `inventory.schema.ts` and `subscription.schema.ts`.
- **Middleware Compatibility:** `requireRoles(...allowedRoles: Array<UserRole | CanonicalRole | Role>)` accepts Prisma `UserRole`, canonical role strings, and `Role` enum members seamlessly.
