# BREZZA-MANAGER-MASTER-001 — Route Inventory (`02-route-inventory.md`)

Verified directly against [route-config.tsx](file:///Users/bibeksah/Documents/bibek-project/cafe-pos/frontend/src/app/router/route-config.tsx) and [navigation.ts](file:///Users/bibeksah/Documents/bibek-project/cafe-pos/frontend/src/app/config/navigation.ts).

## Implemented Manager-Accessible Routes (`15` routes)

| # | Route | Page Component | Status |
|---|---|---|---|
| 1 | `/manager` | `ManagerDashboardPage` | `COMPLETE_VERIFIED` |
| 2 | `/dashboard/manager` | `ManagerDashboardPage` | `COMPLETE_VERIFIED` |
| 3 | `/manager/operations` | `ManagerOperationsPage` | `COMPLETE_VERIFIED` |
| 4 | `/manager/closing` | `ManagerOperationsPage` | `COMPLETE_VERIFIED` |
| 5 | `/manager/outlets` | `ManagerOperationsPage` | `COMPLETE_VERIFIED` |
| 6 | `/manager/approvals` | `ManagerApprovalsPage` | `COMPLETE_VERIFIED` |
| 7 | `/pos/terminal` | `PosTerminalPage` | `COMPLETE_VERIFIED` |
| 8 | `/pos/orders/:orderId` | `OrderDetailPage` | `COMPLETE_VERIFIED` |
| 9 | `/pos/kds` | `KdsPage` | `COMPLETE_VERIFIED` |
| 10 | `/pos/tables` | `TablesPage` | `COMPLETE_VERIFIED` |
| 11 | `/menu` | `MenuManagementPage` (`initialTab="menu"`) | `COMPLETE_VERIFIED` |
| 12 | `/inventory` | `MenuManagementPage` (`initialTab="ingredients"`) | `COMPLETE_VERIFIED` |
| 13 | `/customers` | `CustomersUdharoPage` | `COMPLETE_VERIFIED` |
| 14 | `/expenses` | `ExpensesPage` | `COMPLETE_VERIFIED` |
| 15 | `/reports` | `ReportsPage` | `COMPLETE_VERIFIED` |

Additional shared operational routes accessible to `manager` / `branch_manager`: `/printing/queue` (`PrintQueuePage`), `/audit` (`AuditSecurityPage`), `/finance` (`FinanceOverviewPage`), and `/multi-outlet` (`HqCommandPage`).

## Consolidated / Future Sub-Routes (`PARTIAL` / `MISSING`)
- `/manager/opening`, `/manager/handover`, `/manager/alerts`, `/manager/staff-on-duty` — Opening readiness, operational alerts, and active shift staff are consolidated into `/manager` and `/manager/operations`; dedicated persisted handover sign-off workflow remains `MISSING` / future scope.
- `/manager/approvals/*` category sub-routes, `/orders/*` standalone list sub-routes, `/shifts/*` standalone sub-routes, `/notifications`, `/support/tickets`, `/profile` — Consolidated or future scope (`MISSING` / `PARTIAL`).
