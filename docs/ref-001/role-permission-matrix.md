# REF-001 — Role Permission Matrix

All route authorization middleware calls now reference centralized role constants rather than inline role string literals.

| Constant Group | Constant Key | Allowed Roles |
| :--- | :--- | :--- |
| `ROLE_GROUPS` | `PLATFORM_ONLY` / `Role.PLATFORM_ADMIN` | `platform_admin` |
| `ROLE_GROUPS` | `OWNER_ONLY` / `Role.OWNER` | `owner` |
| `ROLE_GROUPS` | `OWNER_AND_ADMIN` | `owner`, `admin` |
| `ROLE_GROUPS` | `MANAGEMENT` | `owner`, `admin`, `manager`, `branch_manager` |
| `ROLE_GROUPS` | `DASHBOARD_ACCESS` | `owner`, `manager`, `cashier`, `barista`, `waiter`, `accountant`, `inventory_manager` |
| `ROLE_GROUPS` | `AUDIT_READ` | `owner`, `manager`, `accountant` |
| `ROLE_GROUPS` | `AUDIT_EXPORT` | `owner`, `accountant` |
| `ROLE_GROUPS` | `DEVICE_MANAGE` | `owner`, `manager` |
| `ORDER_ROLES` | `POS_ORDER` | `owner`, `admin`, `manager`, `branch_manager`, `cashier`, `waiter` |
| `ORDER_ROLES` | `POS_SETTLE` | `owner`, `admin`, `manager`, `branch_manager`, `cashier` |
| `ORDER_ROLES` | `KDS` | `owner`, `manager`, `cashier`, `barista` |
| `ORDER_ROLES` | `SHIFT` | `owner`, `manager`, `cashier` |
| `PAYMENT_ROLES` | `CONFIG_READ`, `CONFIG_MANAGE`, `REFUND_APPROVE`, `REPORTS_READ` | Per `backend/src/modules/payment/constants/payment-roles.constant.ts` |
| `SUBSCRIPTION_ROLES` | `READ`, `MANAGE`, `SUPPORT_APPROVE` | Per `backend/src/modules/subscription/constants/subscription-roles.constant.ts` |
| `INVENTORY_ROLES` | `CATALOG_READ`, `RECIPE_READ`, `STOCK_READ`, `STOCK_WRITE`, `APPROVE`, `WASTE_RECORD`, `PROFITABILITY_READ` | Per `backend/src/modules/inventory/constants/inventory-roles.constant.ts` |
| `OPERATIONS_ROLES` | `SHIFT_WRITE`, `SHIFT_SUMMARY`, `KITCHEN_TICKET_CREATE`, `KITCHEN_ACCESS`, `TABLE_TRANSFER`, `TABLE_MERGE`, `RECEIPT_READ`, `RECEIPT_REPRINT`, `REPORTS_READ` | Per `backend/src/modules/operations/constants/operations-roles.constant.ts` |
