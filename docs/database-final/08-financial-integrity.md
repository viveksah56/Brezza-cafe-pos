# 08 — Financial Integrity

- **Integer-Paisa `BigInt` Precision:** Verified across `pricing-engine.test.ts`, `phase7-financial-fixtures.test.ts`, `refund-dispute-settlement.test.ts`, `pilot-reconciliation-dry-run.test.ts`, and `phase3-payments-pos.test.ts` (**100% PASS**).
- **Payment Data Integrity:** Unique idempotency keys, merchant credential AES-256-GCM AAD isolation, transactional payment reservations, refundable balance subtraction (confirmed refunds + active reservations + dispute exposure), and separate SaaS vs tenant merchant accounts verified.
