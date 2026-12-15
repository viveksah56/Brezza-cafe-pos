# Changed Files (`35-changed-files.md`)

- `backend/src/modules/order/controller/pos.controller.ts` — Added `dateRange` query parameter forwarding to `getRoleDashboard`.
- `backend/src/modules/order/services/pos.service.ts` — Fixed Top Items aggregation from authoritative Phase 2 `orderItems` (`itemNameSnapshot`, `quantity`, `lineTotalPaisa`) + safe legacy fallback, added Asia/Kathmandu (`+05:45`) `dateRange` window (`today`, `yesterday`, `7d`, `30d`), `recentOrders`, `lowStockCount`, and `outstandingUdharoNpr`.
- `frontend/src/app/config/navigation.ts` — Reorganized Owner sidebar navigation into `Overview`, `Café Operations`, `Products & Inventory`, `Customers & Finance`, and `Administration`.
- `frontend/src/features/pos/api/pos.api.ts` — Updated `PosDashboardData` and `fetchPosDashboard` with `outletSlug` and `dateRange` filters.
- `frontend/src/features/pos/pages/owner-dashboard-page.tsx` — Added Date Range & Outlet selectors, Quick Actions bar, fixed Top Items, Payment Split percentage badges, Low-Stock card, and Recent Orders worklist.
