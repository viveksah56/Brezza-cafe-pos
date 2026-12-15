# BREZZA-FRONTEND-FUNCTIONAL-001 — Database Persistence Results

- **Database Engine:** PostgreSQL with Prisma 7 (`98` models across `26` schema files) and `FORCE ROW LEVEL SECURITY` (`chiyapos_runtime`).
- **Verified Persisted Operations:**
  1. Café Setup Profile update persisted across full browser reload (`fe-integration.spec.ts` — PASS).
  2. Menu 86'd availability toggle persisted across reload (`deep-dialogs-and-negative.spec.ts`, `fe-integration.spec.ts` — PASS).
  3. POS order creation + Cash settlement persisted and surfaced in Order History sheet (`fe-integration.spec.ts` — PASS).
  4. Expense creation, approval, and payment persisted across reload and reflected on `/finance` P&L (`expenses-and-finance.spec.ts` — PASS).
  5. Live `POST /api/v1/customers` created and persisted customer record `c1c739e3-86c9-4d0a-a638-33638f76b814` (`HTTP 201`).
  6. Backend financial & reconciliation unit suites (`40/40 PASS`) verified integer-paisa `BigInt` pricing, VAT extraction, split-payment allocation, refund reservation math, and daily cash/inventory reconciliation.
