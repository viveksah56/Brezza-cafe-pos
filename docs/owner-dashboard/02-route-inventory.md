# Owner-Accessible Route Inventory (`BREZZA-OWNER-MASTER-002`)

| Route | Component | Status | Notes |
|---|---|---|---|
| `/dashboard/owner` & `/owner` | `OwnerDashboardPage` | `COMPLETE_VERIFIED` | Live backend KPIs, sales/payment aggregates |
| `/multi-outlet` (`/hq` redirect) | `HqCommandPage` | `COMPLETE_VERIFIED` | Multi-outlet HQ management |
| `/pos/terminal` | `PosTerminalPage` | `COMPLETE_VERIFIED` | Touch POS, offline Dexie/IndexedDB support |
| `/pos/kds` | `KdsPage` | `COMPLETE_VERIFIED` | Real-time barista/kitchen display |
| `/pos/tables` | `TablesPage` | `COMPLETE_VERIFIED` | Floor map + redesigned `New dine-in order` dialog |
| `/menu` | `MenuManagementPage` | `COMPLETE_VERIFIED` | Categories, items, variants, modifiers, recipes |
| `/settings/payments` | `PaymentSettingsPage` | `COMPLETE_VERIFIED` | Payment provider configuration |
| `/reports` | `ReportsPage` | `COMPLETE_VERIFIED` | Authoritative paisa reports + `DocumentActions` (PDF/Excel/Print) |
| `/printing/queue` | `PrintQueuePage` | `IMPLEMENTED_UNTESTED` | Durable `PrintJob` queue + 80mm PDF + reprint |
| `/staff` | `StaffRolesPage` | `COMPLETE_VERIFIED` | Server-paginated staff & RBAC management |
| `/audit` | `AuditSecurityPage` | `COMPLETE_VERIFIED` | Scoped audit logs |
| `/customers` | `CustomersUdharoPage` | `COMPLETE_VERIFIED` | Customer directory, loyalty/Udharo gated |
| `/expenses` | `ExpensesPage` | `COMPLETE_VERIFIED` | Expense tracking |
| `/finance` | `FinanceOverviewPage` | `COMPLETE_VERIFIED` | Financial overview |
| `/setup` | `SetupPage` | `COMPLETE_VERIFIED` | Café/outlet onboarding |
