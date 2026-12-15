# Table Record Counts & Exemptions (`BREZZA-SEED-001`)

**Total PostgreSQL Tables Audited:** `99` (`0` non-exempt business tables below 100 records)

## High-Volume & Core Business Tables (Observed via `npm run db:seed:verify`)
- `audit_logs`: `100,528`
- `order_items`: `60,302`
- `cafe_orders`: `20,111`
- `order_item_modifiers`: `20,092`
- `stock_movements`: `19,926`
- `bills`: `18,010`
- `payments` / `payment_intents` / `payment_attempts` / `payment_allocations`: `18,009`
- `receipts` / `bill_line_allocations`: `17,993`
- `kitchen_tickets` / `kitchen_ticket_lines`: `14,612`
- `loyalty_ledger_entries`: `8,089`
- `customer_credit_ledger_entries`: `5,395`
- `customer_consents`: `5,033`
- `customers`: `5,030`
- `loyalty_accounts`: `4,055`
- `shifts`: `3,143`
- `menu_items`: `3,095`
- `item_variants`: `2,970`
- `customer_credit_accounts`: `2,708`
- `expenses`: `2,066`
- `cash_movements`: `1,993`
- `subscription_invoices` / `subscription_invoice_lines`: `1,200`
- `subscription_billing_payments`: `1,175`
- `stock_balances`: `1,161`
- `purchase_orders` / `purchase_order_lines`: `1,089`
- `users`: `836`
- `tenants`: `105`
- `outlets`: `187`
- `subscriptions`: `100`

## Documented Table Exemptions (< 100 records by design)
| Table | Count | Reason |
|---|---:|---|
| `_prisma_migrations` | 10 | Prisma internal migration history |
| `roles` | 11 | Fixed canonical RBAC role registry |
| `feature_definitions` | 19 | Canonical subscription feature flag registry |
| `plans` | 4 | Canonical SaaS plan tiers (`starter`, `growth`, `pro`, `custom`) |
| `plan_versions` | 4 | Canonical published plan versions |
| `plan_features` | 61 | Plan-to-feature matrix entries |
| `platform_plans` | 4 | Legacy platform plan summary rows |
| `platform_settings` | 3 | Singleton platform configuration keys |
| `refresh_tokens` | 294 | Runtime authentication secret tokens |
| `rate_limit_buckets` | 36 | Transient rate-limiter state |
| `support_access_grants` | 1 | Scoped test-only support grants (must not be bulk-populated) |
| `subscription_payments` | 1 | Legacy subscription payment table (replaced by `subscription_billing_payments`) |
