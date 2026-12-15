# BREZZA-MANAGER-MASTER-001 — Executive Summary (`00-executive-summary.md`)

## 1. Scope & Architecture
- **Manager & Branch Manager Workspace:** Unified under canonical `"manager"` role (`manager` and `branch_manager` enums preserved in [role.enum.ts](file:///Users/bibeksah/Documents/bibek-project/cafe-pos/backend/src/modules/auth/enums/role.enum.ts) and [rbac.ts](file:///Users/bibeksah/Documents/bibek-project/cafe-pos/backend/src/lib/rbac.ts)) with strict outlet isolation via `resolveScopedOutletId(auth, outletId)` in [plan-guard.middleware.ts](file:///Users/bibeksah/Documents/bibek-project/cafe-pos/backend/src/middleware/plan-guard.middleware.ts).
- **Backend Module (`backend/src/modules/manager/`):** Mounted at `/api/v1/manager` in [routes.config.ts](file:///Users/bibeksah/Documents/bibek-project/cafe-pos/backend/src/routes/routes.config.ts):
  - `GET /api/v1/manager/dashboard` — Live Nepal-day (`Asia/Kathmandu`) operational KPIs, active orders, kitchen queue, table occupancy, open register shifts (`staffOnDuty`), payment breakdown, low-stock/print/sync alerts, and delegated approval limits.
  - `GET /api/v1/manager/outlets` — Authorized outlet summary scoped to `auth.assignedOutletId` for `branch_manager`.
  - `GET /api/v1/manager/operations` — Live daily operations & closing readiness checklist.
  - `GET /api/v1/manager/approvals` & `POST /api/v1/manager/approvals/:type/:id/decision` — Unified Approval Centre delegating to `expenseService.transitionExpenseStatus` and `inventoryService.approvePurchaseOrder` with self-approval prevention (`403 SELF_APPROVAL_FORBIDDEN`), delegated amount caps (`NPR 5,000` expenses / `NPR 25,000` POs -> `403 APPROVAL_LIMIT_EXCEEDED`), and audit logging.
  - `GET /api/v1/manager/export/operations.pdf` & `GET /api/v1/manager/export/operations.xlsx` — Centralized PDFKit & ExcelJS daily operations exports.
- **Frontend Workspace (`frontend/src/features/manager/`):**
  - `ManagerDashboardPage` (`/manager`, `/dashboard/manager`), `ManagerOperationsPage` (`/manager/operations`, `/manager/closing`, `/manager/outlets`), `ManagerApprovalsPage` (`/manager/approvals`), and grouped Manager Sidebar in [navigation.ts](file:///Users/bibeksah/Documents/bibek-project/cafe-pos/frontend/src/app/config/navigation.ts).
  - Fixed Owner & Manager sidebar double-highlight defect by routing `Inventory & Suppliers` to `/inventory` ([route-config.tsx](file:///Users/bibeksah/Documents/bibek-project/cafe-pos/frontend/src/app/router/route-config.tsx)) with `MenuManagementPage` (`key="inventory"`, `initialTab="ingredients"`).
  - Fixed WCAG 2.5.3 `label-content-name-mismatch` on `AppSidebarLayout` avatar button ([app-sidebar-layout.tsx](file:///Users/bibeksah/Documents/bibek-project/cafe-pos/frontend/src/app/layouts/app-sidebar-layout.tsx)).
