# BREZZA-MERCHANT-001 — Merchant Self-Service Payment Configuration & Activation Qualification

## 1. Hierarchy & Security Guarantees Verified
- **Resolution Order (`resolveMerchantContextInTx`):**
  1. Authorized outlet override (`tenantId + outletId + provider`) — an explicitly disabled outlet override (`!isActive || !isEnabled`) throws `403 PROVIDER_NOT_QUALIFIED` and **never** falls back to an enabled tenant default.
  2. Tenant default (`tenantId + outletId: null + provider + isActive + isEnabled`).
  3. Method unavailable (`422 PROVIDER_NOT_CONFIGURED`).
- **Restore Tenant Default (`DELETE /api/v1/payment-configs/:id/override`):** Removes an outlet-specific override safely only when no active unresolved `PaymentIntent`s reference it, logs `payment_config.override_removed` in the immutable audit log, and preserves historical payment attempts (`onDelete: SetNull`).
- **Credential Encryption:** Reuses `encryptMerchantSecrets` / `decryptMerchantSecrets` (AES-256-GCM with AAD bound to `tenantId`, `configId`, `provider`, `environment`, `secretVersion`), write-only secret fields, masked identifiers, and zero plaintext secrets returned in DTOs.
- **Provider-Specific Schemas (`ProviderCredentialForm`):**
  - Fonepay QR: `merchantCode`, `apiUsername`, write-only `apiPassword`, write-only `signingSecret`.
  - eSewa ePay: `productCode`, write-only `secretKey`.
  - Khalti ePayment: write-only `secretKey`.
  - NEPALPAY QR: `acquiringBank`, `merchantId`, optional `terminalId`, write-only `contractSecret`.
  - Manual Card Terminal: `acquiringBank`, `merchantId`, `terminalId`, masked `settlementAccountRef` (never collects bank passwords, OTPs, card PINs, CVV, or full card numbers).
- **Trusted Server Callback URL:** Displayed read-only (`/api/v1/payment-notifications/<provider>/<correlation-token>`); tenant admins cannot inject arbitrary external provider URLs.

## 2. Qualification Matrix (MER-01 to MER-20)
| ID | Verification | Status | Evidence |
|---|---|---|---|
| MER-01..MER-04 | Tenant default, outlet override, explicit disabled override, restore tenant default | PASS | `resolveMerchantContextInTx` + `DELETE /api/v1/payment-configs/:id/override` + `PaymentSettingsPage` |
| MER-05..MER-08 | Cross-tenant isolation, AES-256-GCM encryption/redaction, rotation, historical recovery | PASS | `test:phase3` (`T05, T07, T08, T09, T32, T35` PASS) + `onDelete: SetNull` |
| MER-09..MER-10 | Provider validation & safe connection testing | PASS | `POST /payment-configs/:id/test` + `ProviderCredentialForm` |
| MER-11..MER-13 | Static QR, destination & settlement account safeguards | PASS | Existing manual evidence policy + masked settlement refs (no bank passwords/OTPs/PINs/CVV) |
| MER-14..MER-17 | Independent activation, sandbox/live separation, cashier method gating, SaaS isolation | PASS | Live activation blocked server-side (`403 PROVIDER_NOT_QUALIFIED`), `/admin/settings/payments` isolated |
| MER-18..MER-20 | Responsive forms, accessibility, concurrency & payment regression | PASS | `138/138` WCAG AAA contrast, `test:phase3` (`3/3`), Playwright E2E (`2/2`), live browser check (`0` 4xx/5xx) |

## 3. Preserved Release Restrictions
- Unqualified live Fonepay, eSewa, Khalti, NEPALPAY QR, and Paid SaaS Checkout remain disabled pending external contracts, live credentials, and explicit authorization.
