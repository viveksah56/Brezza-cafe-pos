# 02 — Integrated Workflow Coverage

| Workflow Domain | Verification Suites | Status |
|---|---|---|
| Merchant Onboarding & SaaS | `auth-recovery-and-signup.spec.ts`, `platform-admin-master.spec.ts`, `subscription-master.test.ts`, `phase5-saas-inventory.test.ts` | PASS |
| Owner, Manager & Multi-Outlet | `manager-master.spec.ts`, `manager-master.test.ts`, `fe-integration.spec.ts` | PASS |
| Menu, Inventory & Purchasing | `inventory-staff-master.spec.ts`, `inventory-staff-master.test.ts`, `inventory-concurrency.test.ts`, `phase2-foundation.test.ts` | PASS |
| Cashier & Register Operations | `cashier-master.spec.ts`, `cashier-master.test.ts`, `phase3-payments-pos.test.ts` | PASS |
| Order, Kitchen & Waiter Lifecycle | `cafe-operating-day.spec.ts`, `waiter-master.spec.ts`, `waiter-master.test.ts`, `fe-integration.spec.ts` | PASS |
| Split Billing, Payments & Refunds | `phase3-payments-pos.test.ts`, `cash-fonepay.test.ts`, `esewa-khalti.test.ts`, `nepalpay-manual.test.ts`, `payment-orchestration.test.ts`, `refund-dispute-settlement.test.ts` | PASS (Mock/Contract; Live Gateways Disabled) |
| Customers, Loyalty & Udharo | `phase6-sync-crm-loyalty.test.ts`, `list-optimization.test.ts`, live `POST /api/v1/customers` | PASS |
| Finance, Expenses & Reconciliation | `expenses-and-finance.spec.ts`, `accountant-master.spec.ts`, `phase7-financial-fixtures.test.ts`, `pilot-reconciliation-dry-run.test.ts` | PASS |
| Offline Synchronization & Recovery | `cafe-operating-day.spec.ts` (`setOffline(true/false)`), `phase6-sync-crm-loyalty.test.ts` (`SYNC-001..011`) | PASS |
