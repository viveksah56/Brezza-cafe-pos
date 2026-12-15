# 12 — Database Persistence Evidence

- **Reload & Cross-Session Persistence Verified:**
  - Café Setup profile (`fe-integration.spec.ts` — PASS)
  - Menu 86'd availability toggle (`deep-dialogs-and-negative.spec.ts`, `fe-integration.spec.ts` — PASS)
  - POS order creation + Cash settlement + Order History (`fe-integration.spec.ts` — PASS)
  - Expense creation/approval/payment → `/finance` P&L (`expenses-and-finance.spec.ts` — PASS)
  - Live `POST /api/v1/customers` → `HTTP 201` PostgreSQL UUID (`c1c739e3-86c9-4d0a-a638-33638f76b814`)
  - `82/82` backend PostgreSQL integration, RLS, and concurrency tests (**PASS**)
  - Live reconciliation across `20,118` orders and `18,015` payments confirms `0` orphaned records and `0` negative financial totals.
