# 07 — Payment Qualification

- **Cash & Offline Cash:** `LOCAL_VERIFIED` (`CONDITIONAL_GO` for pilot).
- **Manual Methods (Static QR, Bank Transfer, External Card):** `LOCAL_VERIFIED` (`CONDITIONAL_GO` with merchant evidence policy; zero PCI PAN/CVV/OTP storage).
- **Fonepay, eSewa, Khalti:** `MOCK_VERIFIED` (`26/26` payment unit/contract tests + `3/3` phase3 DB tests PASS) → **NO_GO** for live until `EXT-04`–`EXT-05`.
- **NEPALPAY QR:** Fail-closed `503 BLOCKED_EXTERNAL` → **NO_GO** until official NCHL spec (`EXT-04`).
- **Paid SaaS Checkout:** Separated platform merchant account, currently disabled → **NO_GO** until `EXT-06`.
