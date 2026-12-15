# REF-001 — Enum Ownership Matrix

| Domain | Owning Module | Canonical Source | Consumers |
| :--- | :--- | :--- | :--- |
| Roles (`UserRole`, `Role`) | `auth` | Prisma `UserRole` + `Role` in `auth/enums/role.enum.ts` | `auth`, `tenant`, `outlet`, `device`, `audit`, `order`, `payment`, `subscription`, `inventory`, `operations`, `platform-admin`, `routes.config.ts` |
| Order Lifecycle & POS (`OrderStatus`, `OrderType`, `PosPaymentMethod`, `TableStatus`, `OrderLifecycleStatus`) | `order` | Prisma + `order/enums/order-status.enum.ts` | `order` |
| Payment (`GatewayProvider`, `PaymentIntentStatus`, `PaymentJobStatus`, `RefundStatus`) | `payment` | Prisma + `payment/enums/payment.enum.ts` | `payment` |
| Subscription & SaaS (`BillingInterval`, `PlanVersionStatus`, `PricingBasis`, `SubscriptionLifecycleStatus`, `SupportAccessScope`) | `subscription` | Prisma + `subscription/enums/subscription.enum.ts` | `subscription` |
| Inventory (`BaseUnit`, `InventoryAlertStatus`, `PurchaseOrderStatus`, `RecipeVersionStatus`, `StockMovementType`, `StockTransferStatus`, `UnitDimension`, `WasteKind`) | `inventory` | Prisma + `inventory/enums/inventory.enum.ts` | `inventory` |
| Frontend Domain Mirrors (`UserRole`, `OrderLifecycleStatus`, `PaymentProvider`, `SubscriptionStatus`, `UnitDimension`) | `frontend/src/lib/enums` | `frontend/src/lib/enums/domain.enum.ts` | `frontend/src/lib/rbac.ts` and feature UIs |
