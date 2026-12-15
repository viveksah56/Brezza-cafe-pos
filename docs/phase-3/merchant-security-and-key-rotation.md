# Merchant Security & Key Rotation (`PAY-010`)

**Implementation:** `backend/src/lib/crypto/merchant-secrets.ts`, `backend/src/modules/payment/services/merchant-config.service.ts`

- **Encryption:** AES-256-GCM with 12-byte random IV and contextual AAD (`tenantId:configId:provider:environment:v{secretVersion}`).
- **Write-Only Secrets:** Encrypted secrets are never returned in `GET /payment-configs`, `POST` responses, audit logs, or frontend bundles.
- **Rotation:** Updating secrets increments `secretVersion` while preserving `configVersion` binding on existing `PaymentIntent`s.
- **SSRF & Environment Isolation:** Provider endpoints are strictly allowlisted in `gateway-registry.ts`; production rejects sandbox configs as live tender (`PROVIDER_NOT_QUALIFIED`).
