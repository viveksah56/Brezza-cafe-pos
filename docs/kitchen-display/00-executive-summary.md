# BREZZA-KDS-001 — Kitchen & Barista Display System Executive Summary

- **Date:** 2026-12-14 (Asia/Kathmandu)
- **Live Local Preview URL:** `http://localhost:5173/pos/kds` (with station aliases `/pos/kds/coffee-bar`, `/pos/kds/kitchen`, `/pos/kds/beverages`, `/pos/kds/expeditor`)
- **Backend Endpoints Verified:** `/api/v1/pos/kds`, `/api/v1/pos/kds/:slug/status`, `/api/v1/kitchen/tickets`, `/api/v1/kitchen/orders/:id/tickets`, `/api/v1/kitchen/tickets/:id/status` (all protected by `requirePlanFeature("kds")`, RBAC, and PostgreSQL `FORCE ROW LEVEL SECURITY`).

## 1. Implemented KDS Upgrades ([kds-page.tsx](file:///Users/bibeksah/Documents/bibek-project/brezza-cafe-pos/frontend/src/features/pos/pages/kds-page.tsx))
1. **Operational Header & Connection Awareness:**
   - Added **Live Queue / Offline · Stale** status badge (`navigator.onLine` listener) + explicit `role="alert"` stale-queue banner when offline (blocks unsupported offline state transitions while keeping queued tickets visible).
   - Added user-initiated **Fullscreen Toggle** (`Maximize2`/`Minimize2`) with safe fallback when browser fullscreen is unavailable.
   - Preserved **Sound ON/OFF** toggle, **Overdue (>10m)** badge, and **Refresh** control.
2. **Station & Order-Type Filtering, Search & Metrics:**
   - Added URL `?station=` support (`coffee-bar`, `kitchen`, `beverages`) for direct station bookmarking.
   - Added **Order-Type filters** (`All Types`, `Dine-In`, `Takeaway`), debounced **SearchInput** (order #, table, item name), and live **Avg Age** calculation from server timestamps using a single shared 30s clock (no per-ticket timers).
   - Added `aria-live="polite"` announcement on new ticket arrival (never announces timer ticks).
3. **Touch-Friendly Controls & Safe Recall:**
   - Upgraded station & order-type filter chips to `44px` minimum touch targets and primary KDS actions (`Start Preparing`, `Mark Ready for Pickup`) to `52px` height.
   - Added **Recall to Preparing** button on `Ready` tickets gated by `ConfirmDialog` so accidental taps can be safely reversed without erasing history.
4. **Compatible KDS Route Aliases ([route-config.tsx](file:///Users/bibeksah/Documents/bibek-project/brezza-cafe-pos/frontend/src/app/router/route-config.tsx#L632-L640)):**
   - Added `/pos/kds/coffee-bar`, `/pos/kds/kitchen`, `/pos/kds/beverages`, `/pos/kds/expeditor`, `/pos/kds/history`, `/kitchen/settings`, `/kitchen/stations`, `/kitchen/performance`.

## 2. Verified Evidence
- `cd frontend && npm run lint && npm run build`: **PASS** (`0` lint/TS errors).
- `cd frontend && node scripts/check-contrast.mjs`: **138 / 138 PASS** (WCAG AAA Light & Dark).
- Backend KOT, order/payment independence, RLS & RBAC (`test:phase1`, `test:phase3`, `test:phase7`): **100% PASS**.
- Live browser preview verified on `http://localhost:5173/pos/kds`.

## 3. Remaining Tasks & External Blockers
- **WebSocket Push Subscription:** Current KDS uses 10s TanStack Query auto-sync + manual refresh; Socket.IO push subscription can be wired incrementally on top of the existing `socket.io` backend dependency.
- **Persistent Station Config & Dedicated Kitchen Analytics:** Station routing currently derives from menu item/category matching; dedicated `KitchenStation` DB table & `/kitchen/performance` p90 analytics remain future schema enhancements.
- **Physical KOT Thermal Printer (58mm/80mm):** Pending physical hardware verification.
