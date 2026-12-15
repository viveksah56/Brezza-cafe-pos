# Phase 6 — Conflict Policy & Recovery Runbook

- **Detected Conflict Types (`SyncConflictType`):** `price_mismatch`, `catalog_missing`, `digest_mismatch`, `version_conflict`, `shift_closed`, `stock_shortage`, `device_revoked`, `lease_expired`, `entitlement_expired`, `invalid_protocol`.
- **Resolution Workflow:** Conflicts are stored with immutable `localSnapshot`, `serverSnapshot`, and `capturedPaisa`. Authorized managers/owners resolve via `POST /api/v1/sync/conflicts/:id/resolve` (`approved_compensating`, `rejected_voided`, `dismissed`) with mandatory audit `note`.
