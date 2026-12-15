# BREZZA-WAITER-MASTER-001 — Executive Summary (`00-executive-summary.md`)

## 1. Scope & Architecture
- **Backend Waiter Module (`backend/src/modules/waiter/`):** Mounted at `/api/v1/waiter` in [routes.config.ts](file:///Users/bibeksah/Documents/bibek-project/cafe-pos/backend/src/routes/routes.config.ts):
  - `GET /api/v1/waiter/dashboard`: Outlet-scoped table occupancy, active orders, preparing tickets, ready-to-serve pass queue (ordered oldest-first with line items), and operational alerts. Enforces `resolveScopedOutletId` (`403` on unassigned outlets) and restricts waiters from `/api/v1/cashier/*`, `/api/v1/manager/*`, and `/api/v1/admin/*` (`403`).
  - `POST /api/v1/waiter/tickets/:ticketId/serve`: Marks `ready` kitchen tickets & lines as `served` with `409 INVALID_TICKET_TRANSITION` if not in `ready` state, plus audit logging.
  - `POST /api/v1/waiter/orders/:orderId/request-bill`: Records audited `waiter.bill.requested` cashier handover events while rejecting `paid`/`voided`/`refunded` orders (`409`).
- **Frontend Waiter Workspace (`frontend/src/features/waiter/`):**
  - `WaiterDashboardPage` (`/waiter`, `/dashboard/waiter`) with Ready-to-Serve queue (`Mark Served`), Active Service Orders (`Request Bill`), and mobile bottom navigation (`md:hidden`).
  - Updated `canonical === "waiter"` navigation in [navigation.ts](file:///Users/bibeksah/Documents/bibek-project/cafe-pos/frontend/src/app/config/navigation.ts) and [route-config.tsx](file:///Users/bibeksah/Documents/bibek-project/cafe-pos/frontend/src/app/router/route-config.tsx).
