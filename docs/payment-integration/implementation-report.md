# BREZZA-PAYMENT-001 — Payment Orchestration, Gateway Integration & Qualification Report

- **Date:** 2026-12-14 (Asia/Kathmandu)
- **Architecture:** Express 5 Modular Monolith (`backend/src/modules/payment/`), Prisma 7, PostgreSQL 18 (`FORCE ROW LEVEL SECURITY` on `89` tables), React 19 (`frontend/src/features/payments/`).
- **Monetary Representation:** Exact integer paisa (`BigInt`), basis points for VAT/service charges, deterministic largest-remainder allocation.

---

## 1. Domain Isolation & Security Architecture
- **Tenant Commerce vs Platform Commerce:** Café customer checkout (`payments`, `payment_intents`, `merchant_gateway_configs` with tenant RLS) is strictly separated from Brezza SaaS subscription billing (`platform_*` / `subscription_*`). No tenant can ever fall back to another tenant's or the platform's merchant credentials.
- **Credential Encryption (`backend/src/lib/crypto/merchant-secrets.ts`):** AES-256-GCM authenticated encryption bound with AAD (`tenantId`, `configId`, `provider`, `environment`, `secretVersion`). Raw secrets are never returned to the frontend; identifiers are fixed-length masked (`********XXXX`).
- **SSRF Allowlist (`gateway-registry.ts`):** All external provider HTTP destinations are strictly allowlisted to official HTTPS endpoints (`dev.khalti.com`, `khalti.com`, `rc-epay.esewa.com.np`, `epay.esewa.com.np`, `dev-clientapi.fonepay.com`, `clientapi.fonepay.com`, `sandbox.nchl.com.np`, `nepalpay.nchl.com.np`).
- **Callback Security:** Public callback route `/api/v1/payment-notifications/:provider/:correlation` resolves tenant/outlet context solely from the stored correlation token — never from caller-supplied headers.

---

## 2. Orchestration, Circuit Breaker & Safe Fallback Controls
- **Per-Provider & Per-Merchant Circuit Breaker (`backend/src/modules/payment/domain/circuit-breaker.ts`):** Tracks `CLOSED`, `OPEN`, and `HALF_OPEN` states independently for `provider:{provider}:{env}` vs `merchant:{configId}` so an individual merchant's invalid credentials do not trip the provider-wide circuit. Never initiates real charges as health probes.
- **Safe Fallback Policy (`backend/src/modules/payment/domain/fallback-policy.ts`):**
  - **Safe to offer alternative:** provider disabled, missing config, circuit `OPEN` pre-send, or provider-confirmed terminal `failed` / `cancelled` / `expired`.
  - **Blocks replacement collection:** `initiating`, `pending`, `unknown`, initiation timeouts, lost verification responses, or unconfirmed local QR expiry — requires authoritative verification or manager escalation to prevent double-charging customers.
- **State Machine Guards (`payment-state-machine.ts`):** Terminal `succeeded` intents and refunds cannot be overwritten by out-of-order `pending` or `failed` notifications (`409 INVALID_PAYMENT_TRANSITION`).
- **Concurrency & Idempotency:** Row-level `SELECT ... FOR UPDATE` locks on `payments` in `refund.service.ts` prevent concurrent partial refunds from exceeding the original payment amount; `payment_intents` & `refunds` enforce scoped unique idempotency keys.
- **Live Capabilities & Health Endpoints:**
  - `GET /api/v1/payments/methods` — returns authorized tenant/outlet methods (`Outlet override -> Tenant default -> Unavailable`), declared capabilities, masked identifiers, and live circuit-breaker states.
  - `GET /api/v1/payments/health` — returns live circuit-breaker snapshots and global `ALLOW_LIVE_PAYMENTS` gate status.

---

## 3. Executed Test Evidence
- **Unit & Security Suite (`backend/tests/unit/payment/payment-orchestration.test.ts`):** **5/5 PASS** (`PAY-WF-15/16/22/23` safe vs unsafe fallback, `PAY-WF-37` out-of-order transition protection, circuit breaker merchant/provider isolation & `HALF_OPEN` recovery, `PAY-WF-14/40` AES-256-GCM cross-tenant & cross-env AAD rejection, HTTPS allowlist check).
- **PostgreSQL Integration Suite (`npm run test:phase3`):** **PASS** (`T10-T12, T21-T28, T36, T38-T40, T43` — shift open/movements/close, split bills, cash & manual card settlement, refunds, KOT, tables, receipts & payment reports).
- **Backend Build (`npm run build`):** **PASS** (`0` TypeScript errors, `0` production npm audit vulnerabilities).

---

## 4. Independent Provider Readiness Decisions

| Provider / Method | Adapter & Contract | Local / Mock Verified | Sandbox Verified | Live Readiness | Blocking Requirements |
|---|---|---|---|---|---|
| **CASH** | Implemented (`cash.adapter.ts`) | **PASS** (`test:phase3`) | N/A | **GO** (code/local) | Hosted infra + physical printer + pilot café approval |
| **MANUAL_CARD / STATIC_QR / BANK_TRANSFER** | Implemented (`manual-card.adapter.ts`, explicit manual-declaration workflow) | **PASS** (`test:phase3`) | N/A | **CONDITIONAL_GO** (code) | Explicit reconciliation SOP; never labeled provider-verified |
| **UDHARO** | Implemented (`customer` credit ledger + repayment) | **PASS** (`test:phase6`) | N/A | **GO** (code/local) | Hosted infra + pilot approval |
| **KHALTI** | Implemented (`khalti.adapter.ts` — `/epayment/initiate/` + `/epayment/lookup/`, integer paisa) | **PASS** (adapter & allowlist) | **NO** | **NO_GO** | Authorized Khalti sandbox & live merchant keys + live HTTPS callback test |
| **ESEWA** | Implemented (`esewa.adapter.ts` — HMAC-SHA256 signing + status verification) | **PASS** (adapter & allowlist) | **NO** | **NO_GO** | Authorized eSewa merchant product code/secret + sandbox/live verification |
| **FONEPAY** | Implemented (`fonepay.adapter.ts` — dynamic QR + verification) | **PASS** (adapter & allowlist) | **NO** | **NO_GO** | Official Fonepay merchant API spec + sandbox/live acquiring credentials |
| **NEPALPAY_QR** | Adapter boundary (`nepalpay.adapter.ts`, fails closed without NCHL contract) | **PASS** (boundary & allowlist) | **NO** | **NO_GO** | Approved NCHL acquiring partner specification & merchant credentials |


---

## 5. Phase 02 Reliability, Concurrency & Failure Recovery (`BREZZA-PAY-PHASE-02`)
- **Bounded Verification Retry Policy (`backend/src/modules/payment/resilience/retry-policy.ts`):** Exponential backoff (`5s` base, `60s` cap, `±25%` jitter, `8` max read-only probes). Strictly separated from money-moving operations — unknown initiations and refunds are never blindly retried.
- **Canonical 7-Class Failure Classifier (`backend/src/modules/payment/resilience/failure-classifier.ts`):** Classifies outcomes into `NOT_SENT`, `CONFIRMED_NON_PAYMENT`, `PENDING`, `UNKNOWN`, `VERIFIED_SUCCESS`, `CONFIGURATION_ERROR`, and `RECONCILIATION_REQUIRED`. Customer cancellations (`CUSTOMER_CANCELLED`) and merchant credential errors (`INVALID_CREDENTIALS`) never trip the provider-wide circuit breaker.
- **Durable Recovery Worker (`backend/src/modules/payment/workers/payment-recovery.worker.ts`):** Claims due `pending`/`unknown` intents using PostgreSQL `FOR UPDATE SKIP LOCKED`, retains `unknown` reservations across retry backoff windows, and escalates (`RECOVERY_ESCALATED`) on retry budget exhaustion without ever falsely marking an unresolved `unknown` payment as `failed`.
- **Two Financial Concurrency & Excess-Collection Bugs Fixed in `settlement.service.ts`:**
  1. **`UNKNOWN` Reservation Retention (`PR-08`):** `createAndProcessPaymentIntent` now ALWAYS retains balance reservations for `status = "unknown"` intents regardless of local `expiresAt` until authoritatively resolved.
  2. **Non-Rolling-Back Excess Collection & Liability Ledger (`PR-15`/`PR-16`):** `applySettlementInTx` now commits genuine late/excess `Payment` records, allocates only `allocatablePaisa = min(verified, remaining)` to `bill.paidPaisa`, and commits a `ReconciliationRun` + `ReconciliationItem` (`mismatchType: "unallocated_funds"`) recording `excessLiabilityPaisa` instead of rolling back inside the transaction.
- **Executed Evidence:** `payment-orchestration.test.ts` (**7/7 PASS**), `npm run test:phase3` (**3/3 PASS** against PostgreSQL 18), `backend` `npm run build` (**PASS**), `frontend` `npm run lint && npm run build && check-contrast.mjs` (**138/138 PASS**).


---

## 6. Phase 03 Cash & Fonepay Dynamic QR Qualification (`BREZZA-PAY-PHASE-03`)
- **Cash Adapter (`cash.adapter.ts`):** Qualified via `cash-fonepay.test.ts` + `npm run test:phase3` (PostgreSQL shift movements, partial/full cash settlement, tendered/change separation, refunds, and cash-only operation independent of external gateways).
- **Fonepay Dynamic QR Adapter Boundary (`backend/src/modules/payment/providers/fonepay/`):**
  - `fonepay.signature.ts`: Exact integer-paisa → NPR decimal formatter (`paisaToFonepayAmount`), alphanumeric PRN generator (`<= 25` chars), HMAC-SHA512 hex signing for QR generation (`amount,prn,merchantCode,remarks1,remarks2`) and status enquiry (`prn,merchantCode`), and constant-time `verifyFonepayHmac`.
  - `fonepay.mapper.ts`: Strict `wss://` Fonepay hostname allowlist (`dev-ws.fonepay.com`, `ws.fonepay.com`, `dev-clientapi.fonepay.com`, `clientapi.fonepay.com`), merchant/PRN mismatch rejection, and mandatory amount/currency evidence check (missing paid amount routes to `unknown` for reconciliation rather than false success).
  - `fonepay.adapter.ts`: Fails closed with HTTP `503 BLOCKED_EXTERNAL` whenever official merchant enrollment credentials (`merchantCode`, `username`, `password`, `secretKey`) are missing; injectable `fetch` qualified against isolated mocks.
- **Executed Evidence:** `cash-fonepay.test.ts` (**4/4 PASS**) + `payment-orchestration.test.ts` (**7/7 PASS**) + `npm run build` (**PASS**, `0` TS errors).
- **Fonepay Live/UAT Status:** **`EXTERNAL_BLOCKER` / `NOT_VERIFIED`** — official Fonepay acquiring merchant specification and authorized UAT/production credentials have not yet been provisioned. No fabricated live transactions were executed.


---

## 7. Phase 04 eSewa ePay v2 & Khalti KPG-2 Qualification (`BREZZA-PAY-PHASE-04`)
- **eSewa ePay v2 (`esewa.adapter.ts`):**
  - Verified against exact eSewa ePay v2 HMAC-SHA256 Base64 vector (`5DZywcrTKD0gia/rsSMcrRHmJl+4Tbol6S+lWgdJ94E=`) with constant-time comparison.
  - Hardened status enquiry verification: validates `body.total_amount` against `expectedAmountPaisa` (`AMOUNT_MISMATCH` → `unknown`), maps `AMBIGUOUS` / `FULL_REFUND` / `PARTIAL_REFUND` → `unknown` (reconciliation), and `PENDING` → `pending`.
- **Khalti KPG-2 (`khalti.adapter.ts`):**
  - Enforced strict HTTPS host allowlist on returned `payment_url` (`test-pay.khalti.com`, `pay.khalti.com`, `dev.khalti.com`, `khalti.com`) before redirecting.
  - Handled documented non-2xx (`HTTP 400`) `/epayment/lookup/` responses carrying valid JSON payment states (`Expired`, `User canceled`).
  - Added expected integer-paisa match enforcement on `Completed` (`AMOUNT_MISMATCH` → `unknown` for reconciliation) and refund-state reconciliation mapping (`Refunded`, `Partially refunded`).
- **Executed Evidence:** `esewa-khalti.test.ts` (**3/3 PASS**) + `cash-fonepay.test.ts` (**4/4 PASS**) + `payment-orchestration.test.ts` (**7/7 PASS**) = **14/14 PASS**, `cd backend && npm run build` **PASS** (`0` TS errors).
- **Independent Readiness Status:**
  - **eSewa ePay v2:** **Mock & Signature Qualified** / **Live & Hosted Sandbox `NO_GO`** (requires authorized sandbox/production merchant credentials & hosted HTTPS callback URL).
  - **Khalti KPG-2:** **Mock & Contract Qualified** / **Live & Hosted Sandbox `NO_GO`** (requires authorized Khalti sandbox/live secret key & hosted HTTPS callback URL).


---

## 8. Phase 05 NEPALPAY QR, Static QR, Bank Transfer & Card Terminal (`BREZZA-PAY-PHASE-05`)
- **NEPALPAY QR Boundary (`nepalpay.adapter.ts`):** Fails closed with HTTP `503 BLOCKED_EXTERNAL` until the approved NCHL acquiring partner specification and merchant credentials are obtained. No endpoints, credentials, or signature algorithms were invented.
- **Manual Payment & Evidence Policy (`backend/src/modules/payment/providers/manual/manual-payment.policy.ts`):**
  - Enforces authoritative verification sources (`PROVIDER_API`, `MERCHANT_PORTAL`, `BANK_STATEMENT`, `TERMINAL_RECORD`, `CASH_REGISTER`) and explicitly rejects `CUSTOMER_SCREENSHOT` as sole proof (`NP-07`).
  - Blocks sensitive card/banking data (13–19 digit PANs, CVV, PIN, OTP, bank passwords) from being submitted or persisted (`§7`, `§8`).
  - Enforces authorized receiving bank account matching (`NP-11`), tenant-scoped SHA-256 deduplication fingerprints (`NP-09`, `NP-18`), and manual evidence review transitions (`AWAITING_EVIDENCE → EVIDENCE_SUBMITTED → APPROVED | REJECTED | NEEDS_REVIEW`) where rejected evidence never assumes the underlying payment failed.
  - External card terminal settlements remain explicitly labeled `manual_recorded` (never `provider_verified`).
- **Executed Evidence:** `nepalpay-manual.test.ts` (**4/4 PASS**) + `esewa-khalti.test.ts` (**3/3 PASS**) + `cash-fonepay.test.ts` (**4/4 PASS**) + `payment-orchestration.test.ts` (**7/7 PASS**) = **18/18 PASS**, `cd backend && npm run build` **PASS**.
- **Readiness:** Static QR / Bank Transfer / External Card Terminal policy & adapters **GO (local/code)**; **NEPALPAY QR** **`EXTERNAL_BLOCKER` / `NOT_VERIFIED`** pending NCHL acquiring specification and credentials.


---

## 9. Phase 06 Refunds, Chargebacks, Settlement & Financial Reconciliation (`BREZZA-PAY-PHASE-06`)
- **Refund Engine (`refund.service.ts`):** Enforces `SELECT payment_id ... FOR UPDATE`, independent request vs manager-PIN approval, scoped idempotency keys, cumulative refund limit enforcement (including active `unknown` reservations), and inventory-independent financial refunds.
- **Dispute, Settlement & Bank Reconciliation Policy (`backend/src/modules/payment/domain/dispute-and-settlement.policy.ts`):**
  - `calculateRefundableAmountPaisa`: `Original - ConfirmedRefunds - ActiveReservations - ActiveDisputeExposure` (prevents refunds from overlapping active chargeback exposure).
  - `computeDisputeBankImpact` + `assertValidDisputeTransition`: Keeps dispute status (`OPEN → UNDER_REVIEW → WON | LOST | WITHDRAWN → CLOSED`) strictly separate from bank debits/recoveries (`RF-12` notification without debit = `0`, `RF-15` `LOST` after prior debit = `0` additional debit, `RF-14` `WON` credits back debited funds).
  - `reconcileSettlementBatch`: Exact integer-paisa `netExpectedDeposit = gross - refunds - fee - feeTax + adjustments` (`RF-17`, `RF-18`), never counting settlement deposits as new sales revenue.
  - `computeStatementLineFingerprint` + `evaluateBankMatch`: SHA-256 deduplication for CSV/bank statement imports (`RF-19`) and strict matching requiring bank account, currency, amount, and settlement identity (`RF-20`).
- **Executed Evidence:** `refund-dispute-settlement.test.ts` (**4/4 PASS**) + all prior payment suites (**22/22 PASS** total across 5 suites) + `npm run test:phase3` (**3/3 PASS**) + `cd backend && npm run build` (**PASS**, `0` TS errors).
- **Readiness for `PAY-PHASE-07`:** **GO** (local/code financial recovery & reconciliation engines verified; external provider refund/settlement APIs remain disabled until acquiring specs & sandbox credentials are provisioned).
