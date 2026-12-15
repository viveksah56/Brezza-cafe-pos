# REF-001 — Constant Inventory

| Module | File | Exported Constant | Purpose |
| :--- | :--- | :--- | :--- |
| `auth` | `backend/src/modules/auth/constants/role-groups.constant.ts` | `ROLE_GROUPS` | Shared role groups (`PLATFORM_ONLY`, `OWNER_ONLY`, `OWNER_AND_ADMIN`, `MANAGEMENT`, `MANAGEMENT_CANONICAL`, `DASHBOARD_ACCESS`, `AUDIT_READ`, `AUDIT_EXPORT`, `DEVICE_MANAGE`) |
| `order` | `backend/src/modules/order/constants/order-roles.constant.ts` | `ORDER_ROLES` | POS, KDS, table, shift, refund, and dashboard route authorization groups |
| `payment` | `backend/src/modules/payment/constants/payment-roles.constant.ts` | `PAYMENT_ROLES` | Payment config, checkout, bills, receipt, refund approval, and report route authorization groups |
| `subscription` | `backend/src/modules/subscription/constants/subscription-roles.constant.ts` | `SUBSCRIPTION_ROLES` | Subscription read/manage and support access approval groups |
| `inventory` | `backend/src/modules/inventory/constants/inventory-roles.constant.ts` | `INVENTORY_ROLES` | Inventory catalog, recipe, stock read/write, approval, waste, and profitability groups |
| `operations` | `backend/src/modules/operations/constants/operations-roles.constant.ts` | `OPERATIONS_ROLES` | Operations v3 shift, kitchen, table, receipt, and report route authorization groups |
