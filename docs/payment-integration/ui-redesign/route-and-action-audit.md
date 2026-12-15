# BREZZA-PAYMENT-UI-001 — Route & Action Audit

## 1. Frontend Payment Routes Reconciled
| Route | Component | Allowed Roles | Tab / Scope |
|---|---|---|---|
| `/payments` | `PaymentsWorkspacePage` | Owner, Admin, Manager, Branch Manager, Accountant | `transactions` (Overview & Server-Paginated Ledger) |
| `/payments/transactions` | `PaymentsWorkspacePage` | Owner, Admin, Manager, Branch Manager, Accountant | `transactions` |
| `/payments/pending` | `PaymentsWorkspacePage` | Owner, Admin, Manager, Branch Manager, Cashier | `recovery` (Pending & Uncertain Intents) |
| `/payments/exceptions` | `PaymentsWorkspacePage` | Owner, Admin, Manager, Branch Manager, Accountant | `recovery` |
| `/payments/refunds` | `PaymentsWorkspacePage` | Owner, Admin, Manager, Branch Manager, Accountant | `refunds` (Refund Requests & Approvals) |
| `/payments/disputes` | `PaymentsWorkspacePage` | Owner, Admin, Manager, Branch Manager, Accountant | `refunds` |
| `/payments/settlements` | `PaymentsWorkspacePage` | Owner, Admin, Manager, Branch Manager, Accountant | `reconciliation` |
| `/payments/reconciliation` | `PaymentsWorkspacePage` | Owner, Admin, Manager, Branch Manager, Accountant | `reconciliation` |
| `/payments/health` | `PaymentsWorkspacePage` | Owner, Admin | `reconciliation` (Live Circuit Breaker Health) |
| `/settings/payments` | `PaymentSettingsPage` | Owner, Admin | Merchant Gateway Config & Readiness |
| `/settings/payments/:provider` | `PaymentSettingsPage` | Owner, Admin | Provider-Preselected Config (`fonepay`, `esewa`, `khalti`, `nepalpay`, `manual_card`) |
| `/admin/billing` | `SaasBillingPage` | Platform Admin | Separate Brezza SaaS Subscription Merchant Domain |

## 2. Backend APIs Verified
- `GET /api/v1/payments/workspace/summary` — Real PostgreSQL RLS-scoped aggregation (Confirmed collections, Cash vs Provider-Verified Digital vs Manual, Pending/Unknown intents, Refunded amounts, Reconciliation discrepancies).
- `GET /api/v1/payments/transactions` — Server-side paginated (`default pageSize=20`, options `10/20/50/100`), searchable, filterable by provider & verification source, sortable (`settledAt`, `amountPaisa`).
- `GET /api/v1/payments/pending` — Unresolved `PaymentIntent` queue with `safeToFallback` and `uncertainStatus` flags.
- `GET /api/v1/payments/refunds` — Tenant-scoped refund list with independent `POST /refunds/:id/approve` workflow.
- `GET /api/v1/payments/methods` & `GET /api/v1/payments/health` — Live outlet→tenant method resolution and circuit breaker telemetry.
- `POST /api/v1/bills/:id/payment-intents`, `POST /api/v1/payment-intents/:id/verify`, `POST /api/v1/payment-intents/:id/cancel`, `POST /api/v1/orders/:id/bills/split`, `POST /api/v1/payments/:id/refunds`.
