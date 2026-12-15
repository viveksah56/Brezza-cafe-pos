# REF-001 — Enum Inventory

## Backend Module Enums (Canonical Single Source of Truth)

| Module | File | Enum / Re-export | Source |
| :--- | :--- | :--- | :--- |
| `auth` | `backend/src/modules/auth/enums/role.enum.ts` | `UserRole` | Re-exported from Prisma (`../../../../generated/prisma/client.js`) |
| `auth` | `backend/src/modules/auth/enums/role.enum.ts` | `Role` | Canonical TypeScript enum (`PLATFORM_ADMIN`, `ADMIN`, `OWNER`, `BRANCH_MANAGER`, `MANAGER`, `CASHIER`, `BARISTA`, `WAITER`, `EMPLOYEE`, `ACCOUNTANT`, `INVENTORY_MANAGER`) |
| `order` | `backend/src/modules/order/enums/order-status.enum.ts` | `OrderStatus`, `OrderType`, `PosPaymentMethod`, `TableStatus` | Re-exported from Prisma |
| `order` | `backend/src/modules/order/enums/order-status.enum.ts` | `OrderLifecycleStatus` | Canonical TypeScript enum (`DRAFT`, `HELD`, `CONFIRMED`, `CANCELLED`, `VOIDED`, `COMPLETED`) |
| `payment` | `backend/src/modules/payment/enums/payment.enum.ts` | `GatewayProvider`, `PaymentIntentStatus`, `PaymentJobStatus`, `RefundStatus` | Re-exported from Prisma |
| `subscription` | `backend/src/modules/subscription/enums/subscription.enum.ts` | `BillingInterval`, `PlanVersionStatus`, `PricingBasis`, `SubscriptionLifecycleStatus`, `SupportAccessScope` | Re-exported from Prisma |
| `inventory` | `backend/src/modules/inventory/enums/inventory.enum.ts` | `BaseUnit`, `InventoryAlertStatus`, `PurchaseOrderStatus`, `RecipeVersionStatus`, `StockMovementType`, `StockTransferStatus`, `UnitDimension`, `WasteKind` | Re-exported from Prisma |

## Frontend Domain Enums (`erasableSyntaxOnly` Compatible)

| File | Symbol | Pattern |
| :--- | :--- | :--- |
| `frontend/src/lib/enums/domain.enum.ts` | `UserRole` | `as const` object + union type |
| `frontend/src/lib/enums/domain.enum.ts` | `OrderLifecycleStatus` | `as const` object + union type |
| `frontend/src/lib/enums/domain.enum.ts` | `PaymentProvider` | `as const` object + union type |
| `frontend/src/lib/enums/domain.enum.ts` | `SubscriptionStatus` | `as const` object + union type |
| `frontend/src/lib/enums/domain.enum.ts` | `UnitDimension` | `as const` object + union type |
