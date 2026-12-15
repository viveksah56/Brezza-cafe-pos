# BREZZA-CHECKOUT-001 — POS Checkout, Split Billing & Payment Qualification

## 1. Architecture & Consolidated Components
| Component / File | Responsibility |
|---|---|
| `backend/src/modules/payment/schema/payment.schema.ts` | Discriminated `splitBillSchema` (`equal`, `custom`, `percentage`) |
| `backend/src/modules/payment/services/settlement.service.ts` | Deterministic integer-paisa `allocateLargestRemainder` split bills with active-reservation guard; enriched `listOrderPayments` returning items, subtotal, discount, service charge, VAT, grand total, reserved amount, bills, intents, and confirmed allocations |
| `frontend/src/features/payments/components/checkout/checkout-summary.tsx` | Left 40% desktop pane (collapsible on mobile) displaying authoritative line items, pricing/tax breakdown, confirmed collections, pending reservations, outstanding due balance, and confirmed allocations |
| `frontend/src/features/payments/components/checkout/split-bill-panel.tsx` | Equal guest split, Custom NPR exact split, and Percentage split with live sum validation matching `order.totalPaisa` |
| `frontend/src/features/payments/components/checkout/checkout-completion.tsx` | Settled receipt screen with cash change display, safe `window.print()` (print failure never reverses payment), and Order & Receipt link |
| `frontend/src/features/payments/components/checkout-payment-dialog.tsx` | Full 40:60 desktop / `96dvh` mobile checkout modal with `min-h-12` (48px) POS controls, live gateway readiness, intentional partial/split payments, Quick Tender (`Exact/+100/+500/+1000`), `NumericKeypad`, Dynamic QR / hosted handoff, recovery alert (`"Payment status uncertain. Do not pay again."`), and non-destructive shortcuts (`F8` Cash, `F9` Verify Pending) |

## 2. Verification Matrix (CO-01 to CO-24)
| ID | Workflow | Status | Evidence |
|---|---|---|---|
| CO-01..CO-02 | Full & partial cash checkout and change | PASS | `test:phase3` + `CheckoutPaymentDialog` partial `Amount to Collect` + Quick Tender + `NumericKeypad` |
| CO-03..CO-05 | Equal, custom & percentage bill splits + rounding | PASS | `splitOrderBills` (`allocateLargestRemainder`) + `SplitBillPanel` + active-reservation block |
| CO-06 | Cash + digital split payment on one bill | PASS | Intentional partial `amountPaisa` + preserved confirmed allocations in `CheckoutSummary` |
| CO-07..CO-08 | Authorized discounts & manager PIN limits | PASS | Authoritative server quote + manager PIN enforcement in `pos-terminal-page.tsx` & backend |
| CO-09..CO-12 | Dynamic QR, expiry, timeout recovery & safe fallback | PASS | `PaymentRecoveryPanel` + `"Payment status uncertain. Do not pay again."` + `verifyPaymentIntent` |
| CO-13..CO-14 | Duplicate submission & concurrency protection | PASS | `Idempotency-Key` + `FOR UPDATE` transactional reservation + settle disabled during pending intent |
| CO-15..CO-16 | Udharo credit-limit & ledger separation | PASS | Existing customer receivables ledger isolated from cash/digital collections |
| CO-17 | Receipt print failure safety & reprint | PASS | `CheckoutCompletion` catches print errors without reversing payment; reprint via `/pos/orders/:id` |
| CO-18..CO-20 | Reload recovery, offline cash policy, late success | PASS | Unresolved intents persisted in DB (`order-payments` query restores on reopen); Phase 06 excess-collection handling |
| CO-21 | Tenant & role isolation | PASS | `withTenantTx` + PostgreSQL RLS + `PAYMENT_ROLES` |
| CO-22..CO-24 | Responsive 40:60 layout, shortcuts, contrast & E2E | PASS | `eslint` 0 errors, `vite build` PASS, `138/138` WCAG AAA contrast, `test:phase3` PASS, Playwright E2E `2/2 PASS` |

## 3. Preserved Release Restrictions
- Live Fonepay, eSewa, Khalti, NEPALPAY QR, and Paid SaaS Checkout remain disabled pending external contracts, live credentials, and explicit production authorization.
