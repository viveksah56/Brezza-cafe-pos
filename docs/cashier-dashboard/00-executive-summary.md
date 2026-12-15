# BREZZA-CASHIER-MASTER-001 — Executive Summary (`00-executive-summary.md`)

## 1. Scope & Architecture
- **Cashier Backend Module (`backend/src/modules/cashier/`):** Mounted at `/api/v1/cashier` in [routes.config.ts](file:///Users/bibeksah/Documents/bibek-project/cafe-pos/backend/src/routes/routes.config.ts), reusing `shiftService.getShiftSummary` and `resolveScopedOutletId`:
  - `GET /api/v1/cashier/dashboard`: Shift-scoped sales, completed orders, cash vs digital collections, pending digital payment intents, expected register cash, held orders, failed print jobs, recent outlet orders, and operational alerts.
  - `GET /api/v1/cashier/register`: Active shift, cash registers, cash movement ledger, and closed shift history.
  - `GET /api/v1/cashier/export/shift.pdf` & `GET /api/v1/cashier/export/shift.xlsx`: Centralized PDFKit & ExcelJS shift summaries.
- **Cashier Frontend Workspace (`frontend/src/features/cashier/`):**
  - `CashierDashboardPage` (`/cashier`, `/dashboard/cashier`) and `CashierRegisterPage` (`/cashier/register`) supporting shift open, cash-in/cash-out movements, closing reconciliation, and PDF/Excel exports.
  - Grouped Cashier Sidebar in [navigation.ts](file:///Users/bibeksah/Documents/bibek-project/cafe-pos/frontend/src/app/config/navigation.ts) (`Workspace`, `POS & Floor`, `Customers & Queue`).
  - Added `AppPagination` + `usePagination(10)` to `Recent Shifts` in [reports-page.tsx](file:///Users/bibeksah/Documents/bibek-project/cafe-pos/frontend/src/features/reports/pages/reports-page.tsx).
