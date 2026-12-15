# 10 — Payment & Financial Integrity

Verified by **7** payment/financial unit suites (`26/26 PASS`) + `phase3-payments-pos.test.ts` (**3/3 PASS**):
- **Integer-Paisa `BigInt` Precision:** Golden VAT/service-charge/allocation fixtures pass with `0` floating-point drift (`pricing-engine.test.ts`, `phase7-financial-fixtures.test.ts`).
- **Merchant Credential Security:** AES-256-GCM encryption with tenant/provider AAD isolation; write-only secrets never returned to frontend; SSRF HTTPS provider allowlist enforced (`payment-orchestration.test.ts`).
- **Gateway Adapters:** Cash (`PASS`), Fonepay HMAC-SHA512 mock/contract (`PASS`), eSewa HMAC-SHA256 & Khalti KPG-2 mock/contract (`PASS`), NEPALPAY fail-closed `503 BLOCKED_EXTERNAL` (`PASS`), Manual evidence policy forbidding PCI PAN/CVV/OTP storage (`PASS`).
- **Refunds, Disputes & Reconciliation:** Refundable balance subtracts confirmed refunds, active reservations, and dispute exposure; chargeback WON/LOST never double-debits (`refund-dispute-settlement.test.ts`).
- **Production Restriction Preserved:** Unqualified live digital gateways and paid SaaS checkout remain disabled.
