# BREZZA-FRONTEND-FUNCTIONAL-001 — CRUD & Business Workflow Verification

- **Verified End-to-End CRUD & Mutations (Playwright + Live API):**
  - **Café Setup & Profile:** Update + reload persistence (`fe-integration.spec.ts` — PASS).
  - **Menu & 86'd Availability:** Toggle availability + reload persistence (`deep-dialogs-and-negative.spec.ts`, `fe-integration.spec.ts` — PASS).
  - **POS Orders & Cash Settlement:** Create order → Cash settlement → History sheet (`fe-integration.spec.ts`, `cashier-master.spec.ts` — PASS).
  - **Expenses & Finance P&L:** Create, approve, and pay expense + reload persistence + `/finance` P&L reflection (`expenses-and-finance.spec.ts` — PASS).
  - **Customers:** Live `POST /api/v1/customers` persisted to PostgreSQL (`HTTP 201`, UUID returned).
  - **Inventory & Purchasing:** `/inventory/stock`, `/inventory/counts`, `/inventory/wastage`, `/purchases/orders`, `Add Raw Ingredient` sheet (`inventory-staff-master.spec.ts`, `global-ux-optimization.spec.ts` — PASS).
  - **Platform Admin:** `/admin`, `/admin/cafes`, `/admin/plans`, `/admin/monitoring` (`platform-admin-master.spec.ts`, `fe-integration.spec.ts` — PASS).
  - **Financial Immutability:** Confirmed orders, payments, refunds, and ledger rows use cancel/void/refund/archive workflows rather than destructive physical deletion.
