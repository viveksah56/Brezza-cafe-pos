# Phase 6 — Device Lease & Security Report

- **Lease Issuance:** `DeviceOfflineLease` binds `tenantId`, `outletId`, `deviceId`, `actorUserId`, `catalogVersion`, `capabilities`, `expiresAt`, and HMAC-SHA256 `signature`.
- **RLS Isolation:** All 15 Phase 6 PostgreSQL tables have `ENABLE ROW LEVEL SECURITY` and `FORCE ROW LEVEL SECURITY` with `app.tenant_id` policies for `chiyapos_runtime`.
- **Append-Only Ledgers:** `REVOKE UPDATE, DELETE` is enforced at PostgreSQL level for `sync_receipts`, `sync_changes`, and `loyalty_ledger_entries`.
