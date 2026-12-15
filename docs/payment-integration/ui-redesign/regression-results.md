# BREZZA-PAYMENT-UI-001 — Shared Component, Checkout, Pagination & Verification Summary

## 1. Shared Payment Components Consolidated
| File | Responsibility |
|---|---|
| `frontend/src/features/payments/components/payment-status-badge.tsx` | Semantic status & verification source badges (`Confirmed`, `Pending`, `Verifying`, `Uncertain · Verify`, `Failed`, `Refund Requested`, `Approved (Pending Settlement)`, `Cash Drawer`, `Fonepay/eSewa/Khalti/NEPALPAY Verified`). |
| `frontend/src/features/payments/components/payment-detail-sheet.tsx` | Responsive `AppSheet` (`100vw` mobile / `75vw` tablet / `50vw` desktop) showing authoritative payment record, merchant/provider refs, cash tendered/change, refundable balance, refund history, and idempotent full/partial refund request form. |
| `frontend/src/features/payments/components/payment-recovery-panel.tsx` | Unresolved payment intent workspace enforcing the non-truncated warning `"Payment status uncertain. Do not pay again."` with authoritative `Verify Status` and safe `Cancel` controls. |
| `frontend/src/features/payments/components/checkout-payment-dialog.tsx` | Redesigned cashier checkout with authoritative Bill Total / Confirmed Paid / Outstanding summary, live method readiness (`fetchPaymentMethods`), 48px (`min-h-12`) POS touch controls, Quick Tender (`Exact`, `+100`, `+500`, `+1000`), live Cash Change Due preview, Split Bills, Dynamic QR payload + hosted handoff, and recovery alert. |
| `frontend/src/features/payments/pages/payments-workspace-page.tsx` | Unified `/payments` workspace with real KPI `StatCard`s, shared `ViewToggle` (Table / Cards / List), server-side `AppPagination` (default 20; 10/20/50/100), CSV export, Recovery, Refunds, and Reconciliation & Circuit Health tabs. |

## 2. Qualification Matrix (PUI-01 to PUI-18)
| ID | Verification | Status | Evidence |
|---|---|---|---|
| PUI-01 | All payment routes redesigned | PASS | `/payments/*`, `/settings/payments`, `/settings/payments/:provider`, `CheckoutPaymentDialog` |
| PUI-02 | Uniform controls & semantic badges | PASS | `h-9` desktop controls, `min-h-12` POS checkout controls, `PaymentStatusBadge` |
| PUI-03 | Responsive sheets & dialogs | PASS | `AppSheet` `100vw/75vw/50vw` + `CheckoutPaymentDialog` `max-h-[92dvh]` |
| PUI-04 | Server-side pagination & filtering | PASS | `GET /api/v1/payments/transactions` (`pageSize=20`, options `10/20/50/100`, debounced search, provider/evidence/sort filters) |
| PUI-05 | Table, list & card synchronization | PASS | Shared `transactionsQuery` + `ViewToggle` (`localStorage` persisted) + `AppPagination` |
| PUI-06 | Cash checkout & change | PASS | Quick tender (`Exact/+100/+500/+1000`), live change preview, authoritative backend settlement |
| PUI-07 | Split payments | PASS | `POST /orders/:id/bills/split` + per-bill settlement in `CheckoutPaymentDialog` |
| PUI-08 | Merchant config persistence | PASS | `POST /payment-configs`, `test`, `activate` + `:provider` deep-link pre-selection |
| PUI-09 | Credential protection | PASS | Write-only AES-256-GCM encryption; secrets never returned in API responses |
| PUI-10 | Pending payment recovery | PASS | `PaymentRecoveryPanel` + `"Payment status uncertain. Do not pay again."` + authoritative `verify` |
| PUI-11 | Duplicate payment protection | PASS | `Idempotency-Key` on payment & refund mutations; settle disabled while intent is pending/unknown |
| PUI-12 | Safe fallback | PASS | `safeToFallback` true only for `failed`; uncertain intents require verification first |
| PUI-13 | Full & partial refunds | PASS | `PaymentDetailSheet` refund request + `Refunds` tab independent Manager/Owner approval |
| PUI-14 | Settlement & reconciliation | PASS | `Reconciliation & Health` tab displaying live runs, discrepancies, and circuit breaker states |
| PUI-15 | Tenant & role isolation | PASS | `withTenantTx` + PostgreSQL RLS + `PAYMENT_ROLES` + `RoleRouteGuard` |
| PUI-16 | Subscription merchant separation | PASS | Tenant `/payments` & `/settings/payments` strictly isolated from `/admin/billing` |
| PUI-17 | Responsive & accessibility tests | PASS | `138/138` WCAG AAA contrast checks + keyboard-accessible cards/rows + live browser check |
| PUI-18 | Performance & integrated regression | PASS | `eslint` 0 errors, `tsc -b && vite build` (`3152` modules), Playwright E2E `2/2 PASS` (`7.6s`), backend `npm run build` PASS |

## 3. Preserved Release Restrictions (Remaining Blockers)
- **Locally Qualified:** Cash, Offline Cash, Static QR, Bank Transfer, External Card Terminal, Internal Refunds.
- **Production Activation Blocked (External Dependencies — Kept Disabled):** Live Fonepay Dynamic QR, Live eSewa ePay v2, Live Khalti KPG-2, Live NEPALPAY QR (awaiting NCHL/acquirer spec), Paid SaaS Checkout (awaiting Brezza platform merchant credentials & hosted production environment).
