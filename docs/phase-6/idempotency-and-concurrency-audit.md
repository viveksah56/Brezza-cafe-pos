# Phase 6 — Idempotency & Concurrency Audit

- **Sync Push Idempotency:** `SyncReceipt` enforces unique constraints on `(tenantId, deviceId, eventId)` and `(tenantId, clientOrderUuid)`. Matching `payloadDigest` returns `duplicate` with original `serverOrderId`; mismatched `payloadDigest` creates `SyncConflict` (`digest_mismatch`).
- **Loyalty & Udharo Idempotency:** `LoyaltyLedgerEntry` and `CustomerCreditLedgerEntry` enforce unique `(tenantId, operationKey)`.
- **Concurrency Guards:** `issueCreditCharge` and `redeemLoyaltyPoints` execute atomic conditional SQL `UPDATE ... WHERE outstanding_paisa + amount <= credit_limit_paisa` / `WHERE available_points >= pts` inside `withTenantTx` to prevent concurrent overspend across terminals.
- **Multi-Tab Worker Lock:** `runOutboxSyncOnce` coordinates via `navigator.locks.request` per tenant/device.
