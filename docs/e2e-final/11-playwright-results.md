# 11 — Playwright Qualification Results

- **Total E2E Specifications:** `15` specs under `frontend/tests/e2e/` (including newly created `cafe-operating-day.spec.ts`) + responsive & role specs (`34` total tests).
- **Integrated Workflow Suite Run (`BREZZA-E2E-FINAL-001`, Chromium):**
  - `cafe-operating-day.spec.ts`: **1/1 PASS** (`15.7s` — multi-context Owner + Waiter, POS catalog, Payments/Finance/Inventory sync, offline toggle recovery, RBAC `/admin` block)
  - `fe-integration.spec.ts`: **4/4 PASS** (Setup persistence, POS order → Cash settlement → History sheet, Menu 86 + Inventory/Audit search, Platform Admin live API)
  - `expenses-and-finance.spec.ts`: **1/1 PASS** (Expense create/approve/pay + `/finance` P&L)
  - `cashier-master.spec.ts`: **1/1 PASS**
  - `manager-master.spec.ts`: **1/1 PASS**
  - `waiter-master.spec.ts`: **1/1 PASS**
  - **Combined Integrated E2E Pass Rate:** **9/9 PASS** (`0` failed, `0` skipped)
- **Prior Visual/A11y/Role Runs (Chromium):** `visual-qa-audit.spec.ts` (**PASS**, 14 viewports + 26 Light/Dark Axe `0` violations), `global-ux-optimization.spec.ts` (**2/2 PASS**), `notifications-toast.spec.ts` (**2/2 PASS**), `pin-terminal-step.spec.ts` (**PASS**), `accountant-master.spec.ts`, `auth-recovery-and-signup.spec.ts`, `deep-dialogs-and-negative.spec.ts`, `inventory-staff-master.spec.ts`, `platform-admin-master.spec.ts` (**all PASS**).
- **Untested Cross-Browser Combinations:** Firefox and WebKit require static `vite preview` in CI + Playwright `storageState` auth fixtures to avoid Vite HMR dynamic-import races and backend IP login rate limits.
