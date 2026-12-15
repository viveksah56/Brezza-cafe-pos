# ChiyaPOS Phase 7 — Accessibility & Responsive Report (`QA-007`, `QA-008`)

- **Order History Drawer Fix (`frontend/src/features/pos/components/order-history-drawer.tsx`):**
  - Widened drawer container to `sm:max-w-4xl` on desktop.
  - Added `min-w-0` on grid columns (`md:col-span-5` and `md:col-span-7`) so grid tracks do not overflow their parent container.
  - Added `min-w-0 truncate` on order numbers and `shrink-0` on `StatusBadge` and monetary amounts (`NPR ...`) with explicit `gap-3` between order type and total, eliminating text collision (`TakeawayNPR 813`) and header clipping (`Order ORD-2083-100`).
- **Build & Lint Verification:** `cd frontend && npm run lint && npm run build` passed with `0` ESLint errors and `vite build` completed in `362ms`.
- **External Playwright/Axe CI Gate:** `DEFERRED` — Full automated Playwright + axe-core CI suite is configured to run in `.github/workflows/ci.yml` / staging runner.
