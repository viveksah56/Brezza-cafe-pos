# 08 — Financial Reconciliation Results

## Live PostgreSQL Cross-Module Reconciliation (2026-12-14)
| Check | Observed Value | Status |
|---|---:|---|
| Active Tenants / Outlets | `108` / `190` | VERIFIED |
| Orders / Payments / Stock Movements / Audit Logs | `20,118` / `18,015` / `19,932` / `100,843` | VERIFIED |
| Orphaned `order_items` | **`0`** | PASS |
| Orphaned `payment_allocations` | **`0`** | PASS |
| Orphaned `refunds` | **`0`** | PASS |
| Negative `cafe_orders.total_paisa` | **`0`** | PASS |
| Negative `payments.amount_paisa` | **`0`** | PASS |

- **Deterministic Financial Fixtures (`phase7-financial-fixtures.test.ts` + `pilot-reconciliation-dry-run.test.ts`):** All split-payment, duplicate-collection, concurrent-refund, settlement-fee, daily cash closing, and recipe consumption fixtures **PASS** with exact integer-paisa conservation.
- **Expenses & P&L (`expenses-and-finance.spec.ts`):** Expense creation, approval, and payment persist across reload and reconcile on `/finance` P&L (**PASS**).
