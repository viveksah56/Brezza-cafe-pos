# BREZZA-PAYMENT-FINAL-AUDIT-001 — Independent Release Decisions

| Scope | Qualification Status | Release Decision | Rationale / Remaining Blockers |
|---|---|---|---|
| **Cash POS** | `LOCAL_VERIFIED` | **CONDITIONAL_GO** (Local / Pilot Entry) | All local checkout, change, split-bill, partial-payment, shift ledger, and receipt sheet workflows verified. Production launch requires cloud host, DNS/TLS, physical 58mm/80mm printer test, and Stage 1 pilot. |
| **Offline Cash** | `LOCAL_VERIFIED` | **CONDITIONAL_GO** (Local / Pilot Entry) | Durable Dexie outbox + idempotent server sync verified locally; physical power/network drop test during pilot required. |
| **Static QR** | `LOCAL_VERIFIED` | **CONDITIONAL_GO** (Local / Pilot Entry) | Merchant-side evidence policy & duplicate fingerprint checks verified; merchant QR destination verification required per café during onboarding. |
| **Bank Transfer** | `LOCAL_VERIFIED` | **CONDITIONAL_GO** (Local / Pilot Entry) | Account matching & manual evidence policy verified; receiving bank account verification required per merchant. |
| **External Card Terminal** | `LOCAL_VERIFIED` | **CONDITIONAL_GO** (Local / Pilot Entry) | Approval reference recording & PCI prohibition (no PAN/CVV/OTP) verified; physical terminal reconciliation tested during pilot. |
| **Internal Refunds** | `LOCAL_VERIFIED` | **CONDITIONAL_GO** (Local / Pilot Entry) | Full/partial refunds, cumulative refundable balance, independent approval, and `PaymentDetailSheet` verified. |
| **Automated Reconciliation** | `LOCAL_VERIFIED` | **CONDITIONAL_GO** (Manual Statement Import) | Deterministic matching, duplicate import protection, and discrepancy review verified; automated provider settlement APIs not assumed without provider contracts. |
| **eSewa ePay v2 (Live)** | `MOCK_VERIFIED` / `EXTERNAL_BLOCKER` | **NO_GO** (Disabled) | HMAC-SHA256 Base64 KAT & callback validation pass locally; live sandbox probe timed out (`rc.esewa.com.np`); requires staging HTTPS callback host and live merchant credentials. |
| **Khalti KPG-2 (Live)** | `MOCK_VERIFIED` / `EXTERNAL_BLOCKER` | **NO_GO** (Disabled) | Initiation/lookup & host allowlist pass locally; requires authorized Khalti sandbox/live merchant secret key and HTTPS return URL. |
| **Fonepay Dynamic QR (Live)** | `MOCK_VERIFIED` / `EXTERNAL_BLOCKER` | **NO_GO** (Disabled) | HMAC-SHA512 & mapper pass locally; requires official Fonepay Dynamic QR merchant UAT contract and credentials. |
| **NEPALPAY QR (Live)** | `MOCK_VERIFIED` (Fail-Closed) / `EXTERNAL_BLOCKER` | **NO_GO** (Disabled) | Adapter fails closed (`503 BLOCKED_EXTERNAL`); requires official NCHL / acquiring bank technical specification and UAT credentials. |
| **Paid SaaS Subscriptions** | `DISABLED` / `EXTERNAL_BLOCKER` | **NO_GO** (Disabled) | Separate platform merchant domain preserved; live SaaS checkout blocked pending Brezza platform merchant credentials and independent qualification. |
| **Full Payment Ecosystem (Commercial Launch)** | `PARTIAL` (`LOCAL_VERIFIED` + `EXTERNAL_BLOCKER`) | **NO_GO** (for Commercial Launch) | Zero open internal P0/P1 payment defects; blocked solely by external infrastructure (cloud host, DNS/TLS, hosted Sentry, Redis), live digital gateway contracts/credentials, physical printer qualification, and Stage 1 pilot sign-off. |
