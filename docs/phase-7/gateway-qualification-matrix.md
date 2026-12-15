# ChiyaPOS Phase 7 — Gateway Qualification Matrix (`QA-004`)

| Gateway / Rail | Mode | Local Integration Status | Live Production Credential Verification |
| :--- | :--- | :--- | :--- |
| Cash / Counter Tender | Local POS | PASS (`test:phase3`) | N/A (local tender) |
| Udharo / Customer Credit | Local POS Ledger | PASS (`test:phase6`) | N/A (internal ledger) |
| Khalti ePayment | Sandbox / Adapter | PASS (`test:phase3` mock/sandbox) | BLOCKED (requires live merchant credentials & callback URL) |
| eSewa / Fonepay QR | Adapter | PASS (`test:phase3` adapter contract) | BLOCKED (requires live merchant credentials & webhook TLS endpoint) |

- **Production Guardrail:** `MERCHANT_SECRET_KEY` (>= 32 chars) is mandatory in `NODE_ENV=production` (`backend/src/config/env.ts`), and `ALLOW_UNVERIFIED_DIGITAL_SETTLEMENT=false` is strictly enforced.
