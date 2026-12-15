# ChiyaPOS — Phase 5 Master Implementation Prompt
## SaaS subscriptions, dynamic entitlements and recipe-based inventory

Act as a senior full-stack SaaS architect, PostgreSQL engineer, inventory domain engineer and QA lead. Implement Phase 5 directly in the existing `Brezza_Cafe_Pos_System` repository. Do not stop at architecture proposals, mock screens or TODOs. Deliver migrations, real APIs, integrated UI, automated tests and evidence-based reports.

## 1. Scope, references and prerequisites

Use the existing Node.js/Express 5 modular monolithic MVC, TypeScript, PostgreSQL, Prisma, React + Vite, Axios, TanStack React Query, React Router and Breeze v2 Tailwind/shadcn/Base UI architecture. Verify installed versions and follow existing conventions. Keep API calls in feature `api/` folders. Reuse shared request validation, auth, global error handler, tenant transaction helper, idempotency, job/outbox and audit mechanisms.

Read `product-and-technical-spec.md` (especially sections 1, 3–6, 8), design system v2, Phase 1–4 prompts and their actual reports if present. Inspect the repository; the previous static audit is not proof of current status. Reconcile all proposed names with existing models and routes instead of creating duplicates. Preserve existing API contracts; where the approved contract is `{data,status,meta}`, use it consistently with typed errors and request IDs. If the current contract differs, document it and use a coordinated, tested migration rather than breaking existing clients.

Verify before implementation:
- Phase 1: non-owner runtime role, forced RLS for tenant-owned data, tenant transaction scope, RBAC, outlet permissions, migrations, audit and auth.
- Phase 2: authoritative catalog/pricing, integer-paisa BigInt, immutable order line snapshots, atomic order operations and idempotency.
- Phase 3: qualified payment settlement, refund/void state machines, order vs payment vs kitchen status, durable events and reconciliation; verify cash locally even if digital provider access is blocked.
- Phase 4: semantic design tokens, accessible components and responsive layouts.

Record missing prerequisites as blockers. Implement independent safe work while blocked; never bypass authorization, RLS or payment verification to make tests pass. No live gateway calls unless explicitly authorized; no real customer data in tests. Scope excludes full offline sync, loyalty/Udharo, Flutter, IRD/CBMS and fiscal certification. Phase 6 must later integrate offline order events with the same inventory idempotency rules.

## 2. Task inventory

| ID | Deliverable | Priority |
|---|---|---|
| SAAS-001 | Subscription lifecycle and state machine | P1 |
| SAAS-002 | Platform-admin custom and versioned plans | P1 |
| SAAS-003 | Typed feature registry and quotas | P1 |
| SAAS-004 | Backend, UI and job entitlement enforcement | P0 |
| SAAS-005 | Trial, renewal, grace and expiry | P1 |
| SAAS-006 | Upgrades, downgrades and proration policy | P1 |
| SAAS-007 | Subscription invoices and verified billing | P1 |
| SAAS-008 | Tenant suspension and reactivation | P1 |
| SAAS-009 | Platform revenue and subscription analytics | P1 |
| SAAS-010 | Scoped support access and auditing | P1 |
| INV-001 | Ingredients, units and conversions | P1 |
| INV-002 | Versioned recipes and modifier consumption | P1 |
| INV-003 | Exactly-once business-effect sale consumption | P0 |
| INV-004 | Suppliers and purchase orders | P1 |
| INV-005 | Goods receiving, adjustments and counts | P1 |
| INV-006 | Outlet stock transfers | P1 |
| INV-007 | Waste, spoilage and damaged stock | P1 |
| INV-008 | Low-stock alerts | P1 |
| INV-009 | Costing, COGS and profitability | P1 |
| INV-010 | Append-only stock ledger and reconciliation | P0 |
| QA-P5-001 | Qualification and regression tests | P0 |

## 3. Repository inventory and architecture

Inventory all existing schema files, migration history, routes, services, repositories, pages, scheduled jobs, test commands, role constants, feature keys and payment interfaces. Map each requirement to evidence with file paths; distinguish complete, partial, missing, blocked and not applicable. Record baseline build/typecheck/test output before editing.

Suggested structure (adapt in place):
```
backend/src/modules/
  subscription/{controllers,services,repositories,routes,schema,domain,jobs}
  inventory/{controllers,services,repositories,routes,schema,domain,jobs}
  supplier/
  purchase/
  report/
  platform-admin/
backend/prisma/schema/{subscription,inventory,purchase}.prisma
frontend/src/features/
  platform-admin/{api,components,hooks,pages}
  subscriptions/{api,components,hooks,pages}
  inventory/{api,components,hooks,pages}
  purchases/{api,components,hooks,pages}
  reports/{api,components,hooks,pages}
docs/phase-5/
```
Controllers handle HTTP, Zod schemas validate, services implement domain rules and scoped transactions, repositories receive transaction clients. No Prisma calls in React, controllers' business logic, or arbitrary unscoped background jobs. Reuse `withTenantTx` or its verified equivalent; platform-global plan management uses explicitly scoped privileged paths, never a generic RLS bypass. Separate tenant-owned operational rows, platform-owned published plan catalog, and platform billing records with reviewed access policies. Use parameterized SQL for locks and non-owner DB tests. Store UTC timestamps, display Asia/Kathmandu and BS where existing supported converter is verified.

## 4. SaaS: data model and migration

Extend existing models where feasible. Proposed entities:
- `Plan`: stable code, name, description, visibility, archive flag, display order.
- `PlanVersion`: immutable published terms, billing interval, pricing basis (flat/base plus per-outlet or per-outlet), basePricePaisa, outletUnitPricePaisa, includedOutlets, currency NPR, effectiveAt, version; draft editable only.
- `FeatureDefinition`: stable registered key, description, value type (boolean, integer quota or approved typed config), validation schema, default deny.
- `PlanFeature`: planVersionId, featureKey, validated typed value; explicit unlimited representation rather than negative magic number.
- `TenantFeatureOverride`: tenant, feature key/value, reason, approval actor, start/end, audit, version. No override may bypass security or provider qualification.
- `Subscription`: tenant, planVersionId, status, trialEndsAt, periodStart/End, graceEndsAt, cancelAtPeriodEnd, renewalMode, optimistic version.
- `SubscriptionChange`: requested/approved/effective version, quote, timing, idempotency key and reason.
- `SubscriptionInvoice`, `SubscriptionInvoiceLine`: immutable amounts and policy snapshots, currency, due date, unique period/kind key, credit adjustment links.
- `SubscriptionPayment` / allocation: separate from cafe order payments, verified references, billing status, unique settlement evidence; reuse verified infrastructure only with explicit platform scope.
- `EntitlementUsage` or transactional counters if necessary: resource scope, usage, quota reservation; reconcile with source counts.
- `SupportAccessGrant`: tenant, support actor, permission scope, reason/ticket, expiry, consent/approval, revokedAt, audited actions.
- Durable job and event records using existing framework.

Add uniqueness, checks, foreign keys, tenant-safe composite relations, indexes for expiry and billing due dates. Where supported, partial unique indexes enforce one effective subscription per tenant and one open invoice per business key. Use checked SQL migrations for unsupported Prisma features. Backfill existing plans and subscriptions without overwriting existing commercial terms. Create deterministic dry-run migration report with counts and totals; test fresh database and migration of populated fixture. Never drop production tables or reset database.

## 5. SAAS-001/005/006/008: lifecycle

Document a transition matrix: `TRIALING -> ACTIVE`, `ACTIVE -> PAST_DUE`, `PAST_DUE -> ACTIVE` on qualified settlement or `SUSPENDED`/`EXPIRED` at policy deadline, cancellation now or at period end, reactivation only on approved conditions. Distinguish subscription suspension and manual security suspension; payment must not lift a security hold. Plan changes are requests with effective timestamps, not arbitrary status edits. Preserve historical terms.

Use explicit interval `[periodStart, periodEnd)` and documented calendar-month behavior including month-end, leap year and timezone. Jobs use UTC instants, transactional locks, idempotent period keys, lease/claim, retries and dead-letter/recovery visibility. Duplicate workers or restarts must not generate duplicate invoices, renewals or suspensions. Trial conversion needs confirmed activation policy; do not silently charge a stored method.

Recommended policy defaults (configurable and documented; not contractual claims): trial length and grace length set by platform admin; upgrade effective after approved charge/settlement when applicable; downgrade at next period end; no destructive deletion of tenant data for over-limit downgrade. Preserve historical reports, data export and billing/account recovery as policy permits, and safe completion/refund/reconciliation of existing orders. Block new restricted operations with explicit messages. If a financial action has already occurred externally, record/reconcile it even when a plan expires. Define suspension behavior for active shifts and outstanding orders. Preserve security denial independently.

Proration: choose and document deterministic policy, e.g. remaining UTC seconds in period with integer-paisa rational arithmetic, explicit rounding and signed credit/debit lines; preview quote, expiry, version, effective date; recompute on server and invalidate stale quote. No invented provider auto-debit. Support manual invoicing/verified payment if auto-renew charging not qualified. Record plan, price and active billable outlet-count snapshot. Define mid-cycle outlet changes and billing cutoff explicitly.

## 6. SAAS-002/003: plan designer and defaults

Platform Admin may create, edit draft, clone, preview, publish, schedule, archive and compare plans; published versions immutable. Existing subscribers remain on contracted version unless an explicit approved migration is scheduled. Archiving prevents new sales but preserves existing contracts and historical invoices. Provide public/private custom plans and tenant-specific assignment with audited reason. Do not hardcode Starter/Growth/Pro logic in authorization. The initial spec gives indicative price bands, not final price commitments:

| Feature | Starter | Growth | Pro |
|---|---|---|---|
| Outlet limit | 1 | up to 3 | Unlimited |
| Staff limit | 3 | 15 | Unlimited |
| Core orders, cash/manual QR, shifts, receipts | Yes | Yes | Yes |
| KDS, tables, recipe inventory, reconciliation | No | Yes | Yes |
| Loyalty/Udharo, Tally export | No | Entitlement only until implemented | Entitlement only until implemented |
| Multi-outlet central menu, advanced analytics, public API/webhooks | No | No | Entitlement only where implemented |
| Audit access window | 30 days | 12 months | Per approved full-audit policy |
| Indicative NPR monthly | 1,500–2,500 | 4,000–6,000 | 8,000+/outlet |

Resolve spec ambiguity: Growth allows 1–3 outlets while Pro advertises advanced multi-outlet central administration; distinguish basic outlet count from central menu and cross-outlet analytics. Do not promise unavailable modules. Clearly show `available`, `not implemented`, `external qualification required` independently of entitlements. Prices and billing basis need explicit operator approval before publishing; seed draft defaults only if no approved existing plan exists. Custom plan creation supports registered feature keys, not arbitrary code execution or new unimplemented business functionality.

Plan builder: sections for identity, pricing, billing cycle, limits, feature matrix, audit tier, visibility, trial/grace rules, customer preview and impact summary. Validate duplicate codes, invalid feature types, negative prices, bad quotas, hidden dependency conflicts. Preview monthly total based on outlet count. Offer comparison across published versions. No raw gateway credentials in plan or billing screens.

## 7. SAAS-004: entitlement enforcement

Central entitlement resolver takes authenticated tenant identity, operation, resource scope and current instant. Resolve independent constraints in order: valid actor and tenant/outlet access, operational/security gate, subscription policy, published plan version, valid feature override, resource quota. RBAC is separate; an enabled feature never grants a role permission. Tenant overrides cannot bypass platform safety gates or provider restrictions. Unknown feature keys fail closed. For unavailable modules, return distinct reason.

Implement `requireFeature(key)` and transactional `assertQuota`/reservation or verified equivalents. Guard APIs, scheduled jobs, exports, webhooks/business workflows and UI. Feature/limit checks must be race-safe at resource creation; lock tenant/quota scope and perform check plus insert in same transaction. Count active resources consistently (document archived staff/outlets, pending invitations, disabled devices). For quota reduction, prevent further creation but preserve access according to policy; provide admin remediation. Quota example: last available outlet slot and two concurrent creates -> exactly one success.

Expose read-only effective entitlements with limits, usage, reason, effective version, expiry and availability. Cache only if tenant-scoped and bounded, invalidate on every plan/subscription/override/usage change and enforce authoritative transactional quota checks. Never rely on stale frontend cache as authorization. Distinct errors: `PLAN_FEATURE_LOCKED`, `PLAN_LIMIT_REACHED`, `SUBSCRIPTION_EXPIRED`, `TENANT_SUSPENDED`, `FEATURE_UNAVAILABLE`; use established global error conventions. UI uses permission gates, upgrade prompts, current usage, grace notice and safe read-only views. Direct API tests mandatory.

Retention: distinguish plan-based audit *visibility/access* from actual legal/security retention. Do not delete mandatory records on downgrade. Apply approved retention/export policies independently.

## 8. SAAS-007/009/010: billing, analytics and support

Separate SaaS subscription money from merchant sales and merchant gateway credentials. Platform invoices use platform's own authorized collection configuration, not tenant merchant accounts. Invoice line totals stored as BigInt paisa; status derived from verified allocations, no paid toggle. Duplicate callbacks/retries settle once. Late payment and overpayment enter explicit reconciliation. Manual bank transfer requires authorized finance verification and audit evidence. Credit notes/adjustments append records, never rewrite issued invoice totals. Invoice PDF is a commercial billing document, not a claim of certified fiscal compliance.

Dashboard metrics from real DB queries: active/trial/past-due/suspended subscriptions, paying tenants, billable outlets, plan distribution, normalized monthly recurring revenue (MRR), collected revenue, outstanding invoices, churn and renewals. Distinguish MRR from cash collected and merchant GMV. Specify date range, cohort, cancellation definition and exclusions. Separate recurring amounts, one-time fees, tax, credits, refunds and trial amounts. Use decimal-string JSON for BigInt money; do not cast to unsafe JS numbers. Paginate, filter and authorize exports.

Support access: scoped, time-limited, reason/ticket, approval according to policy, least privilege, read-only default; deny gateway secrets, password/PIN hashes and unrelated tenants. Record grant/use/revoke and actual support actor, not a fake tenant user. Re-check expiry on every request; session invalidation on revoke. Platform-admin actions scoped and logged, not universal access via header.

## 9. Inventory: domain models, precision and invariants

Proposed tenant-owned entities, extend existing equivalents:
- `Ingredient` with normalized code/name, baseUnit dimension, active flag, optional reorder policy.
- `UnitConversion` / packaging definition with exact rational conversion within same dimension (mass, volume, count). g/ml/piece as base display units; use documented fixed-point subunits (e.g. mg, microliter, piece counts) where needed; no float.
- `Recipe`, immutable `RecipeVersion`, `RecipeLine`, variant/modifier recipe delta, yield/servings. Scope to item/variant/outlet as appropriate.
- `StockLocation`, `StockBalance` (on-hand and value projections), `StockMovement` (append-only), `StockCostSnapshot`, `OrderConsumption` / event link, optional reservation if required.
- `Supplier`, `SupplierIngredient`, `PurchaseOrder`, `PurchaseOrderLine`, `GoodsReceipt`, `GoodsReceiptLine`, supplier return record.
- `StockCount`, `StockCountLine`, `StockAdjustment`, `WasteRecord`, `StockTransfer`, `StockTransferLine`.
- `InventoryAlert` and job/event links.
- Optional lot/expiry tracking only if required by validated scope; do not claim FEFO/batch traceability without implementation.

Use BigInt fixed-point quantities or bounded exact decimal with one canonical precision policy, validated before persistence. Avoid unsafe conversion of Decimal/BigInt to JS Number. Money remains integer paisa; intermediate unit cost is a rational or fixed-precision Decimal, final movement values integer paisa with explicit rounding residual handling. Document all supported scales and maximum values. Disallow ambiguous units (no converting ml to g without explicit ingredient-specific approved conversion). Quantity positive on commands; ledger delta signed. Same tenant/outlet composite FKs, stable source IDs, unique effect keys. Index movement history by tenant/outlet/ingredient/time and source. No deleting stock history or mutating old recipe versions.

## 10. INV-001/002: ingredients and recipes

CRUD ingredients, package conversions and thresholds per outlet; prevent deleting historical references; archive instead. Ingredient list shows on-hand, base unit, average cost, reorder threshold, stock status and last movement. Use accessible filters and pagination.

Recipe editor: choose product/variant, yield count, ingredients and amounts; model modifier additions/substitutions with clear precedence, reject negative final consumption and invalid units. Version recipes on publish; resolve effective version on confirmed order line and freeze ingredient quantities (including modifiers, yield, scaling and quantity) with that order's pricing/operational snapshot. Never deduct using today's recipe for yesterday's order. Missing recipe on a trackable product must create visible configuration issue; policy blocks new sale or allows explicitly approved untracked sale, never silent zero COGS. Non-stock services explicitly classified. Recipe cost preview uses current outlet costs; historical COGS uses actual movement costs.

Example: 1 milk tea uses 8 g tea, 150 ml milk and 10 g sugar. Three cups with extra 20 ml milk each consume 24 g tea, 510 ml milk and 30 g sugar. At example rates NPR 0.80/g tea, NPR 0.10/ml milk, NPR 0.12/g sugar, ingredient cost = NPR 73.80 total (NPR 24.60/cup). These are fixtures, not actual market prices.

## 11. INV-003/010: consumption, ledger and concurrency

Choose and document one consumption trigger. Recommended for existing Phase 3 flow: post inventory consumption when confirmed order lines are released for actual preparation/fulfillment, not every payment attempt or retry. For counter items not routed to kitchen, use explicit fulfilled/accepted-for-preparation event as mapped by the order service. This avoids ignoring prepared unpaid or voided orders. If repository has approved settlement-based trigger instead, reconcile migration and specify separate preparation/waste accounting; never use two triggers for same line. Split payments, duplicate callbacks, receipt printing, order status polls and reconcilers must not duplicate deductions.

Freeze recipe quantities at line confirmation. For each eligible line/revision, acquire scoped stock locks in deterministic ingredient/location order. Insert movement with unique stable source effect key (tenant, outlet, order line/revision, recipe component, effect kind) or consumption record with equivalent uniqueness. Update projected quantity/value in same transaction as movement, order transition, audit/outbox when in same DB. If durable asynchronous processing is necessary, write source event atomically with order and replay worker idempotently; expose pending/failed inventory effects and reconcile before claiming completion. Handle crash before/after commit, duplicate delivery, out-of-order events and bounded retries. Do not perform external I/O while holding locks.

Stock ledger includes movement ID, tenant, outlet/location, ingredient, signed quantity, signed value, reason/type, source reference, actor/device, occurredAt, postedAt, correlation/idempotency and optional reversal link. Opening, receive, consumption, adjustment, count variance, waste, transfer dispatch/receipt, return and reversal are explicit movement types. Projection equals opening + all movements. Audit events do not replace stock ledger. Correct mistakes with authorized compensating movements. No update/delete of posted entries; enforce via DB privileges/constraints/triggers appropriate to architecture.

Negative stock: configurable policy; recommended reject new preparation when insufficient for strictly tracked ingredients, with authorized audited override if policy allows. Never discard an already completed sale or confirmed funds due to stock shortage; record exception and pending/negative movement under explicit reconciliation policy. Do not fabricate positive stock. If negative stock is allowed, document provisional costing and subsequent variance entries; do not silently recalculate past COGS.

Void before preparation releases reservation if used; no consumption. Void after preparation records waste classification without second decrement. Refund does not automatically restore ingredients; separately record verified physically reusable returns with authorization and link. Repeated void/refund/reversal cannot reverse more than original quantities. Changes after confirmation post incremental consumption or explicitly permitted return/waste events, never rewrite history. Inventory-disabled plans: do not silently stop ledger processing for already tracked outlets or existing orders; document safe policy for ongoing tracking, read access and resumption.

## 12. INV-004/005: procurement and counts

Supplier management: tenant-scoped contact details, items/pack sizes, active state; permission-controlled export. Purchase orders draft -> submitted/approved -> partially received -> received/closed or cancelled, with immutable approved line terms; allow partial receipts and authorized quantity/cost variance, prevent over-receipt unless explicit approval. Purchase order creation itself does not increase stock. Goods receipt confirms actual quantities and valuation; atomically append positive stock movements, update received quantities and stock projection, link supplier and PO. Unique receipt request idempotency key. Taxes, discounts, freight and nonrecoverable amounts allocated using documented costing policy and exact deterministic remainder distribution. Do not create vendor accounting/payables module unless required; distinguish purchasing cost from vendor settlement.

Stock counts: draft counted quantities, snapshot ledger version, compare to actual with concurrency-safe cutoff, reject stale counts or rebase with explicit approval. Posting a count creates signed variance movements once. Adjustments require reason and manager authorization; no editable balance field. Supplier returns post authorized negative quantity/value at documented cost basis; prevent exceeding eligible receipts and reconcile value differences.

## 13. INV-006/007/008: transfers, waste and alerts

Transfer within same tenant only. States draft -> approved -> dispatched -> partially received -> received/closed; cancellation before dispatch, controlled return after dispatch. Dispatch atomically reduces source and increases dedicated in-transit ledger/location; receipt moves transit quantity and associated historical value to destination. Carry original cost, handle partial receive, discrepancy/loss and reversal with audit; no stock creation or double receipt. Lock locations consistently. Source and destination outlet permissions checked for each action. Cross-tenant transfer denied even for forged IDs.

Waste/spoilage: record quantity, reason, operator, date, optional evidence; apply cost basis; require authorization for above-threshold adjustments. Distinguish waste of raw ingredients from prepared-item void already consumed. Do not decrement twice. Show waste value separately in reports.

Low stock: per-outlet thresholds in base units, evaluate after stock changes and periodic reconciliation. Dedupe open alerts; acknowledge, resolve on recovery, reopen only on new breach or defined hysteresis. Show real data, sync timestamp and unit; no fake notifications. Use authorized notification channels only, fallback in-app.

## 14. INV-009: costing and reporting

Use moving weighted-average cost as proposed default for ordinary cafe stock; confirm accounting policy before launch. Example: 1,000 g at Rs 800 plus 500 g at Rs 500 yields 1,500 g valued Rs 1,300, average Rs 0.866666.../g. A 24 g issue costs Rs 20.80, remaining quantity 1,476 g and value Rs 1,279.20. Compute exact rational from current quantity/value, round movement value at defined paisa boundary, preserve residual in remaining value; final depletion clears residual. Transfers carry source movement cost, destination blends on receipt. Do not compute historical costs from latest ingredient price. If negative stock or returns require variance, post separate audited valuation adjustment.

Reports: stock on hand, stock valuation, movement history, low stock, purchases by supplier, transfer transit, waste, recipe cost, COGS, gross margin, inventory reconciliation. Gross profit = recognized net sales excluding collected tax minus attributable COGS; disclose recognition time, refunds, discounts and waste treatment; not net profit. Prepared unpaid orders and cost recognition require consistent policy. Keep untracked/unknown cost separate from true zero. Report COGS/profitability as provisional if inventory coverage incomplete. Use immutable snapshots and correct outlet/date filters. Provide CSV export with formula injection protection and tenant/role authorization. No sensitive data across tenants.

## 15. API contracts (proposed, reconcile with existing routes)

All tenant identity derived from authenticated context; tenant-facing APIs never accept arbitrary tenant scope. Explicit authorized platform tenant administration is separately scoped and audited. Prefix `/api/v1` if current version uses it. Use cursor pagination, Zod, standardized responses, decimal strings, ISO timestamps, idempotency and optimistic version/If-Match where appropriate.

| Method and path (relative) | Behavior |
|---|---|
| GET/POST /platform/plans | list/create draft |
| PATCH /platform/plans/:id/draft | edit draft |
| POST /platform/plans/:id/publish | publish immutable version |
| POST /platform/plans/:id/clone | clone to draft |
| POST /platform/plans/:id/archive | stop new assignments |
| GET /platform/features | registered feature definitions |
| GET /platform/subscriptions | filtered subscriptions |
| POST /platform/subscriptions/:id/suspend | approved manual suspension |
| POST /platform/subscriptions/:id/reactivate | guarded reactivation |
| GET /platform/billing/invoices | platform billing |
| POST /platform/billing/invoices/:id/verify-payment | verified payment workflow |
| GET /platform/analytics/subscriptions | actual metrics |
| POST /platform/support/grants | scoped support grant |
| POST /platform/support/grants/:id/revoke | revoke grant |
| GET /subscription | current terms, usage and status |
| GET /subscription/entitlements | effective permissions and quotas |
| POST /subscription/change/quote | authoritative quote |
| POST /subscription/change | request plan change |
| POST /subscription/cancel | schedule/execute permitted cancellation |
| GET /subscription/invoices | own invoice history |
| GET/POST /inventory/ingredients | list/create |
| PATCH /inventory/ingredients/:id | validated update/archive |
| GET/POST /inventory/recipes | list/create draft |
| POST /inventory/recipes/:id/publish | publish recipe version |
| GET /inventory/balances | outlet-scoped projections |
| GET /inventory/movements | ledger pagination |
| GET/POST /inventory/suppliers | suppliers |
| GET/POST /inventory/purchase-orders | procurement |
| POST /inventory/purchase-orders/:id/approve | approval |
| POST /inventory/purchase-orders/:id/receipts | receive stock |
| POST /inventory/adjustments | approved adjustment |
| GET/POST /inventory/counts | stock counts |
| POST /inventory/counts/:id/post | post variance |
| GET/POST /inventory/transfers | transfers |
| POST /inventory/transfers/:id/dispatch | dispatch |
| POST /inventory/transfers/:id/receive | receive |
| POST /inventory/waste | record wastage |
| GET /inventory/alerts | low-stock alerts |
| POST /inventory/alerts/:id/acknowledge | acknowledge |
| GET /reports/inventory | valuation/usage |
| GET /reports/profitability | COGS and margin |

Add missing draft-edit, approval, cancellation, archive and export endpoints where domain requires. No generic endpoints accepting final balance, paid status, calculated totals, arbitrary role or entitlement flags. State transitions explicit and guarded. Document per-endpoint role, feature key, outlet restriction, input/output, errors, idempotency and transaction boundary.

Example response shape if approved global envelope:
```json
{
  "data": {
    "ingredientId": "ing_example",
    "baseUnit": "g",
    "onHandQuantity": "1476",
    "stockValuePaisa": "127920"
  },
  "status": "success",
  "meta": { "requestId": "req_example" }
}
```
Quantity string here is display/base-unit quantity; document exact scale in wire contract. Reuse project convention rather than imposing a conflicting envelope. Monetary values never float; format NPR safely without precision loss.

## 16. Authorization and frontend experience

Platform Admin: published/draft plan designer, feature matrix, tenant subscription details, invoice/collection queue, subscription analytics, support grants and audit. No automatic tenant operational access.
Owner: own subscription, quote/change, invoices and limits, ingredient/recipe catalog, all authorized outlets, purchasing, inventory valuation, profitability.
Manager: assigned outlet stock, purchase approvals and transfers per permission, count/adjustment/waste approval, reports; no platform plan edits.
Cashier: POS availability and permitted order preparation workflow; no arbitrary stock changes or cost/credential views.
Barista/Waiter: authorized preparation/availability workflows only; no supplier finance, platform billing or unrestricted inventory exports.
Enforce every role server-side, with route permission matrix. UI visibility is not security. Support actual existing role identifiers and granular permission framework.

Use Breeze v2 semantic OKLCH tokens, `text-*-ink` for text on neutral surfaces, foreground pairs on filled buttons, icon+label status, Figtree and Nepali fallback, tabular money, 44px operational touch targets. Reuse shared forms, DataTable, MetricCard, PageHeader, status badges and confirmation dialogs. Responsive at 320/390/768/1024/1440, keyboard and contrast checks. Full loading, empty, error, success, forbidden, upgrade, over-limit, stale-version and offline/unavailable states. Use real API data, no production fake plan counts or mock inventory. Invalidate tenant-keyed React Query caches after mutations; reset on tenant/logout change. API calls in corresponding feature api folders.

## 17. Mandatory qualification — 45 scenarios

Use disposable PostgreSQL with actual RLS runtime credentials, fixtures for two tenants and at least two outlets per tenant, all relevant roles, deterministic fake clock, concurrent requests, failure injection and mock provider results as appropriate. Record commands, expected/actual, pass/fail/blocked and evidence path. External real billing qualification separately gated. Test both direct API and service behavior; UI alone insufficient.

| ID | Required scenario and expected outcome |
|---|---|
| T01 | Verify prerequisite security/money invariants and regressions |
| T02 | Fresh migration succeeds with new tables/policies |
| T03 | Existing fixture migration preserves plan contracts and stock/money reconciliation |
| T04 | Cross-tenant direct DB reads/writes blocked by RLS |
| T05 | Forged outlet and tenant IDs denied across inventory/billing routes |
| T06 | Unauthorized role cannot edit plans, view cost or approve sensitive actions |
| T07 | Create/clone/validate custom draft; invalid values rejected |
| T08 | Publish plan version; published terms immutable |
| T09 | Existing subscription retains original terms after new publication/archive |
| T10 | Effective override scope, expiration and invalidation correct |
| T11 | API, UI and background job entitlement enforcement consistent |
| T12 | Unknown/unimplemented features fail closed without privilege escalation |
| T13 | Concurrent last-slot creates allow exactly one, with correct usage |
| T14 | Downgrade over limit does not delete data and blocks new excess resources |
| T15 | Trial, period boundary, leap/month-end and grace rules deterministic |
| T16 | Duplicate renewal workers produce one invoice and one transition |
| T17 | Upgrade/downgrade quote, stale rejection and exact proration golden cases |
| T18 | Unverified subscription payment cannot activate; duplicate verified settlement once |
| T19 | Manual suspension persists despite payment; safe recovery actions scoped |
| T20 | Support grant expiry/revocation, denied secrets, audit actual actor |
| T21 | MRR, cash collected, outstanding and GMV correctly separated |
| T22 | Ingredient unit/pack conversions exact; invalid dimension rejected |
| T23 | Ingredient/archive and recipe referential integrity |
| T24 | Recipe version/variant/modifier/yield consumption golden fixture |
| T25 | Recipe edit does not alter confirmed historical order snapshots |
| T26 | Preparation trigger creates expected stock movements exactly once |
| T27 | Duplicate payment callbacks, split tenders, reprint and replay do not deduct twice |
| T28 | Concurrent stock use respects negative-stock policy and projection equality |
| T29 | Crash/rollback after event or movement resumes without duplicate or lost effect |
| T30 | Void before preparation, prepared void and refund use correct waste/return rules |
| T31 | Partial PO receipt posts exact quantity/value; duplicate receipt blocked |
| T32 | Unauthorized over-receipt/variance and invalid purchase transitions rejected |
| T33 | Weighted average golden case, rounding residual and final depletion correct |
| T34 | Count posting handles stale version, retries and authorized variances |
| T35 | Transfer dispatch/partial receipt conserves quantity and value including transit |
| T36 | Duplicate transfer receipt, cross-tenant transfer and unauthorized outlet denied |
| T37 | Transfer discrepancy/return and supplier return audit/ledger correct |
| T38 | Waste posting and prepared-item void classification avoid double deduction |
| T39 | Low-stock alerts dedupe, resolve and reopen correctly |
| T40 | Ledger immutability, reversal caps and projection reconciliation |
| T41 | Historical COGS and gross margin use snapshots, unknown cost disclosed |
| T42 | Exports scoped, paginated and protected against CSV formula injection |
| T43 | Frontend real API role workflows, plan builder and inventory lifecycle |
| T44 | Accessibility, responsive layout, long Nepali labels and cache isolation |
| T45 | Backend/frontend builds, lint/type checks and Phase 1–4 regression suites |

Additional tests discovered during implementation are mandatory for their affected features; do not cap at 45. Include concurrent job replay and stock movement stress, deadlock/serialization retry boundedness, performance baselines and failure handling. A mocked success is not a real provider qualification. Never report tests not run as passed.

## 18. Reports, acceptance gates and delivery

Generate:
```
docs/phase-5/
  baseline-inventory.md
  prerequisite-verification.md
  database-migration-report.md
  subscription-state-machine.md
  plan-feature-and-quota-matrix.md
  billing-and-proration-policy.md
  support-access-security.md
  inventory-model-and-unit-policy.md
  recipe-consumption-and-idempotency.md
  stock-ledger-and-costing-audit.md
  procurement-transfer-workflows.md
  api-contract.md
  route-role-coverage.md
  test-results.md
  issue-tracker.md
  remaining-tasks.md
  phase-5-final-report.md
  task-tracker.json
```
Each task row: id, title, priority, scope, status (`COMPLETE`, `PARTIAL`, `MISSING`, `BLOCKED`, `DEFERRED`, `NOT_APPLICABLE`), file evidence, migrations, test IDs, dependency, blockers, next action. Use actual counts: completed tasks / 21 in-scope tasks, separately show blocked and deferred; if exclusions change denominator, explain and give both original and revised totals. Tests reported separately from task completion. Complete means implemented, integrated, verified and documented. Never count fixture data, stubs, route presence or mock UI as implementation. Include actual commands and results, known performance, security findings, external dependencies and deployment rollback/recovery notes. Do not commit credentials or secrets.

Release gates: Phase 1 RLS/RBAC intact; dynamic plans with immutable versions, correct entitlements and concurrency-safe quotas; subscription invoice and settlement safety; immutable versioned recipes; exactly-once stock movements and reconciled balance/value; purchase/transfer/waste/count workflows qualified; historical COGS and report truthfulness; responsive accessible real-data pages; no regression in POS/payment workflows. Block rollout if P0 issues remain. Live billing activation, commercial pricing and accounting policy require operator approval; external payment qualification remains distinct.

Execution: inspect -> baseline -> migrations and plan versioning -> entitlement/lifecycle/billing -> ingredient/recipe ledger -> consumption integration -> procurement/transfer/waste/count -> analytics/UI -> automated qualification -> final report. Implement actual code now, not a new plan. Make incremental safe changes and verify each stage. Do not begin Phase 6 until this gate is reviewed; design event IDs to be compatible with later offline replay.

## 19. Technical reference links

- PostgreSQL row-level locking: https://www.postgresql.org/docs/18/explicit-locking.html
- Prisma ORM v7 transactions and bounded retry: https://www.prisma.io/docs/orm/v7/prisma-client/queries/transactions
- Product-specific requirements: supplied `product-and-technical-spec.md`; design: supplied Breeze v2 and previous prompts.
These references support technical implementation mechanisms; proposed subscription, costing and consumption policies in this prompt are design decisions to validate against the repository and business requirements.
