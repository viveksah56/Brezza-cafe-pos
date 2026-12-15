# 05 — Duplicate Component Audit

- **Shared Component Inventory:** `49` canonical `.tsx` primitives under `frontend/src/components/shared/` (layout, TanStack Table v9 `DataTable`, `AppPagination`, `ViewToggle`, `AppSheet`, `ConfirmDialog`, `NotificationToast`, `StatCard`, `StatusBadge`, `IconContainer`, `ProductMedia`, `PaymentGatewayLogo`, form fields).
- **Consolidations Completed:**
  - Single centralized Axios client (`frontend/src/lib/api/http-client.ts`) — `0` duplicate API clients.
  - All `13` legacy raw `<SheetContent>` panels unified to canonical `100vw / 75vw / 50vw` + `overscroll-contain`.
  - All `5` non-UI `transition-all` declarations replaced with explicit property transitions.
  - All hardcoded feature status colors consolidated onto semantic tokens (`0` remaining).
  - Native `ThemeProvider` aliased in `frontend/vite.config.ts` to eliminate React 19 `next-themes` `<script>` warning (`INC-011`).
