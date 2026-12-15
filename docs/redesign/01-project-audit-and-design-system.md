# Phases 1–4 — Project Audit, 60-Route Inventory, Design System & WCAG AAA Contrast

## 1. Architecture & Route Inventory
- **Total Registered Routes in [route-config.tsx](file:///Users/bibeksah/Documents/bibek-project/brezza-cafe-pos/frontend/src/app/router/route-config.tsx):** **`60`**
  - **Public / Auth (`6`):** `/`, `/register`, `/create-account`, `/forgot-password`, `/pin-login`, `/access-unavailable`
  - **Platform Admin (`12`):** `/admin`, `/admin/cafes`, `/admin/cafes/:slug`, `/admin/plans`, `/admin/billing`, `/admin/billing/invoices/:invoiceId`, `/admin/devices`, `/admin/support`, `/admin/activity`, `/admin/users`, `/admin/settings`, `/admin/monitoring`
  - **Owner & Workspace Core (`14`):** `/owner`, `/dashboard/owner`, `/menu`, `/inventory`, `/settings/payments`, `/reports`, `/printing/queue`, `/setup`, `/staff`, `/audit`, `/multi-outlet` (+ `/hq` redirect), `/customers`, `/expenses`, `/finance`
  - **Role Dashboards & Operations (`27`):** `/dashboard/administration`, `/dashboard/manager`, `/dashboard/cashier`, `/dashboard/barista`, `/dashboard/waiter`, `/dashboard/staff`, `/dashboard/accounting`, `/accountant`, `/dashboard/inventory`, `/inventory-staff`, `/inventory/stock`, `/inventory/counts`, `/inventory/wastage`, `/purchases/orders`, `/manager`, `/manager/operations`, `/manager/closing`, `/manager/outlets`, `/manager/approvals`, `/cashier`, `/cashier/register`, `/waiter`, `/pos/terminal`, `/pos/orders/:orderId`, `/pos/kds`, `/pos/tables`, plus `*` catch-all redirect.

## 2. Centralized Design System & Refinements Made ([index.css](file:///Users/bibeksah/Documents/bibek-project/brezza-cafe-pos/frontend/src/index.css))
- **Preserved Brand Primitives:** `--brand-teal: #007A87`, `--brand-amber: #E06A3B`, `--brand-cream: #FDFBF7`.
- **Typography Fix:** Updated `--app-font-sans` to prioritize `"Figtree Variable"` and `"Noto Sans Devanagari Variable"` ahead of system fallbacks so the bundled `@fontsource-variable/figtree` font is actively rendered across all pages.
- **Dimension Tokens Standardized:** Added `--sidebar-width: 15.5rem` (`248px`) and `--sidebar-collapsed-width: 4rem` (`64px`) alongside `--control-height: 2.5rem` (`40px`), `--control-height-touch: 2.75rem` (`44px`), `--table-header-min-height: 2.75rem` (`44px`), `--table-row-min-height: 3.5rem` (`56px`), and `--table-action-size: 2.5rem` (`40px`).
- **Global Accessibility Landmark:** Added a WCAG 2.2 AA `Skip to main content` link (`href="#main-content"`) and `id="main-content" tabIndex={-1}` in [app-sidebar-layout.tsx](file:///Users/bibeksah/Documents/bibek-project/brezza-cafe-pos/frontend/src/app/layouts/app-sidebar-layout.tsx), propagating keyboard bypass support to all authenticated routes.
- **Responsive Overflow Fix (`320px`):** Fixed a `15px` horizontal overflow (`scrollWidth: 335` vs `320`) on `/dashboard/inventory` caught by Playwright by removing duplicate outer `p-4 md:p-6` padding inside `breeze-page`, adding `min-w-0` on grid/section containers, and adding `flex-wrap` to section headers and alert action rows in [inventory-dashboard-page.tsx](file:///Users/bibeksah/Documents/bibek-project/brezza-cafe-pos/frontend/src/features/inventory/pages/inventory-dashboard-page.tsx).
- **Terminology Consistency:** Replaced remaining `"HQ"` UI strings with `"Multi-Outlet"` in [multi-outlet-page.tsx](file:///Users/bibeksah/Documents/bibek-project/brezza-cafe-pos/frontend/src/features/multi-outlet/pages/multi-outlet-page.tsx) and `en`/`ne` locale files.

## 3. Automated Contrast Audit (`node scripts/check-contrast.mjs`)
- **Result:** **`138 / 138 PASS` (`0` failed)** — **69/69 Light mode** + **69/69 Dark mode**.
- **Measured Ratios:**
  - Light `foreground / background`: `17.24:1`; `primary-foreground / primary`: `9.02:1`; `muted-foreground / background`: `7.77:1`; `destructive-foreground / destructive`: `8.31:1`; `sidebar-foreground / sidebar`: `9.02:1`.
  - Dark `foreground / background`: `16.84:1`; `primary-foreground / primary`: `10.71:1`; `muted-foreground / background`: `11.28:1`; `destructive-foreground / destructive`: `10.00:1`; `sidebar-foreground / sidebar`: `15.65:1`.
  - All 76 text pairs exceed **7.0:1 (WCAG AAA)**; all 62 non-text/focus/chart pairs exceed **5.0:1 (WCAG AA+)**.
