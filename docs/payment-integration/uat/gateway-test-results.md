# BREZZA-PAYMENT-UAT-001 — Executed Test, Signature, Recovery & Reconciliation Evidence

## 1. Executed Test Commands & Results
- **Unit, Signature, Contract, Fault-Injection & Financial Fixtures:**
  - Command: `cd backend && npx tsx --test tests/unit/payment/*.test.ts`
  - Result: **26/26 PASS** (`6` suites, `0` failed, `242ms`):
    - `cash-fonepay.test.ts` (4/4): HMAC-SHA512 vector, exact paisa→NPR conversion, PRN uniqueness, missing amount → `unknown`, wrong merchant/PRN failure, fail-closed without credentials.
    - `esewa-khalti.test.ts` (3/3): eSewa official HMAC-SHA256 Base64 known-answer vector (`8gBm/:&EnhH.1/q` → `5DZywcrTKD0gia/rsSMcrRHmJl+4Tbol6S+lWgdJ94E=`), tampered callback rejection, `COMPLETE` / `AMBIGUOUS` / amount-mismatch mapping; Khalti host allowlist, `Completed` lookup, amount mismatch, and `Expired`/`Canceled` handling.
    - `nepalpay-manual.test.ts` (4/4): NEPALPAY `503 BLOCKED_EXTERNAL` fail-closed boundary, screenshot-only evidence rejection, wrong bank account rejection, PCI PAN/CVV/OTP storage prohibition.
    - `payment-orchestration.test.ts` (7/7): Safe vs unsafe fallback, out-of-order notification protection, circuit breaker `CLOSED → OPEN → HALF_OPEN`, AES-256-GCM AAD tenant isolation, SSRF HTTPS endpoint allowlist, 7-class failure classifier, bounded exponential backoff retry.
    - `phase7-financial-fixtures.test.ts` (4/4): Fixtures A–D (split payment NPR 1,000 = Cash 400 + Fonepay 600; duplicate late digital excess liability; concurrent refund balance; settlement & chargeback net bank reconciliation).
    - `refund-dispute-settlement.test.ts` (4/4): Cumulative refundable balance, chargeback lifecycle (`WON`/`LOST`), settlement fee variance, duplicate bank statement deduplication.
- **Database Integration & Security Suite:**
  - Command: `cd backend && npm run test:phase3`
  - Result: **3/3 PASS** (`822ms`) — shift open/close, split bills, cash/manual card settlement, cumulative refund guard, AES-256-GCM AAD secret isolation, cross-tenant config isolation, unqualified live provider `403` block.

## 2. Live Sandbox Connectivity Probes (Non-Financial, Read-Only)
- `GET https://rc.esewa.com.np/api/epay/transaction/status/?product_code=EPAYTEST&total_amount=100&transaction_uuid=BREZZA-UAT-PROBE-001` → **TIMEOUT (8000ms)** from local execution environment (`EXTERNAL_BLOCKER`).
- `POST https://dev.khalti.com/api/v2/epayment/lookup/` (no merchant key) → **TIMEOUT (8000ms)** from local execution environment (`EXTERNAL_BLOCKER`).
- No fabricated sandbox payments or bank settlements are claimed.

## 3. UAT Matrix (UAT-01 to UAT-20)
- `UAT-01` (Approved API Contract): `MOCK_VERIFIED` for eSewa/Khalti; `EXTERNAL_BLOCKER` for Fonepay Dynamic QR & NEPALPAY NCHL merchant specs.
- `UAT-02, UAT-04, UAT-05, UAT-06, UAT-07` (Live Sandbox Auth, Initiation, Checkout, Verification, Callbacks): `MOCK_VERIFIED` across all adapters; `EXTERNAL_BLOCKER` for live external sandbox execution (requires authorized merchant sandbox credentials, public HTTPS callback host, and outbound reachability to Nepal gateway sandboxes).
- `UAT-03, UAT-08..UAT-20` (Signature KATs, Amount/Ref Mismatch, Invalid Creds, Pending/Expiry/Timeout Recovery, Duplicate/Replay/Concurrency, Safe Fallback, Late Success, Tenant Isolation, Refunds & Financial Reconciliation): **26/26 unit/contract + 3/3 DB integration PASS (`MOCK_VERIFIED`)**.
