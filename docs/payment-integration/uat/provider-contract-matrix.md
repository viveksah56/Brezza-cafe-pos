# BREZZA-PAYMENT-UAT-001 — Provider Contract & Sandbox Qualification Matrix

Verification Date: `2026-12-14`

| Gateway | Contract Version | Official Source | Mock Status | Live Sandbox Status | Production Status | Unresolved Gaps / Blockers |
|---|---|---|---|---|---|---|
| **Cash** | Brezza Register Ledger v1 | Internal POS Spec | `MOCK_VERIFIED` | `SANDBOX_VERIFIED` | `PRODUCTION_AUTHORIZED` | None (local register + offline outbox qualified) |
| **Manual Card / Static QR / Bank Transfer** | Merchant Evidence Policy v1 | Internal POS Spec | `MOCK_VERIFIED` | `SANDBOX_VERIFIED` | `PRODUCTION_AUTHORIZED` | None (merchant-side evidence + no PAN/CVV/OTP enforced) |
| **eSewa ePay v2** | Form v2 + Status Enquiry (`HMAC-SHA256 Base64`, signed fields `total_amount,transaction_uuid,product_code`) | `developer.esewa.com.np/pages/Epay`, `Test-credentials` | `MOCK_VERIFIED` (6/6) | `EXTERNAL_BLOCKER` (outbound sandbox probe to `rc.esewa.com.np` timed out at 8s from local network) | `NOT_VERIFIED` | Live HTTPS callback host, merchant production `product_code` & signing secret |
| **Khalti KPG-2** | Server `POST /epayment/initiate/` + `POST /epayment/lookup/` (integer paisa, no HMAC) | `docs.khalti.com/khalti-epayment/` | `MOCK_VERIFIED` (4/4) | `EXTERNAL_BLOCKER` (no `KHALTI_SECRET` configured; outbound probe to `dev.khalti.com` timed out at 8s) | `NOT_VERIFIED` | Authorized Khalti sandbox/live merchant secret key & public HTTPS return URL |
| **Fonepay Dynamic QR** | Dynamic QR (`HMAC-SHA512`, unique PRN, status enquiry) | `fonepay.com/business` | `MOCK_VERIFIED` (4/4) | `EXTERNAL_BLOCKER` | `NOT_VERIFIED` | Official Fonepay Dynamic QR merchant UAT contract & merchant credentials |
| **NEPALPAY QR** | NCHL / Acquirer Dynamic QR | `nchl.com.np/merchant-enrollment/` | `MOCK_VERIFIED` (2/2 fail-closed) | `EXTERNAL_BLOCKER` | `NOT_VERIFIED` | Official NCHL / acquiring bank technical spec & UAT credentials (kept disabled fail-closed) |
