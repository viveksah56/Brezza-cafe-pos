# Payment Qualification (`12-payment-qualification.md`)

| Provider | Local Qualification | Sandbox Qualification | Live Qualification | Notes |
|---|---|---|---|---|
| **Cash** | `COMPLETE_VERIFIED` | `NOT_APPLICABLE` | `EXTERNAL_BLOCKER` | Verified in Phase 3 tests + POS Checkout E2E (`fe-integration.spec.ts`) |
| **Udharo (Credit)** | `COMPLETE_VERIFIED` | `NOT_APPLICABLE` | `EXTERNAL_BLOCKER` | Verified in Phase 6 CRM/Udharo credit limit & FIFO repayment tests |
| **Khalti** | `COMPLETE_VERIFIED` (UI logo + server block) | `EXTERNAL_BLOCKER` | `EXTERNAL_BLOCKER` | Official SVG logo integrated; unverified live settlement blocked server-side (`403 UNVERIFIED_DIGITAL_SETTLEMENT_BLOCKED`) |
| **eSewa** | `COMPLETE_VERIFIED` (UI logo + server block) | `EXTERNAL_BLOCKER` | `EXTERNAL_BLOCKER` | Official SVG logo integrated; unverified live settlement blocked server-side |
| **Fonepay** | `COMPLETE_VERIFIED` (UI logo + server block) | `EXTERNAL_BLOCKER` | `EXTERNAL_BLOCKER` | Official SVG logo integrated; unverified live settlement blocked server-side |
| **NEPALPAY** | `COMPLETE_VERIFIED` (UI logo + server block) | `EXTERNAL_BLOCKER` | `EXTERNAL_BLOCKER` | Official SVG logo integrated; unverified live settlement blocked server-side |
