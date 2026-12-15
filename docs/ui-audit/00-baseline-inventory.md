# UI-AUDIT-001 — Baseline Inventory

- **Repository:** `/Users/bibeksah/Documents/bibek-project/cafe-pos`
- **Design System:** Breeze ChiyaPOS v2.0 (OKLCH tokens, Figtree Variable, Noto Sans Devanagari, light default + dark mode).
- **UI Rule Enforced:** Root `frontend/src/components/ui/*` shadcn components kept 100% untouched (`.agents/rules/shadcn-ui-rule.md`).
- **Browser Automation Stack:** `@playwright/test` + `@axe-core/playwright` (`frontend/playwright.config.ts`) running against live Vite (`http://localhost:5173`) and Express 5 (`http://localhost:8000`).
