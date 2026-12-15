# ChiyaPOS Phase 7 — Audit & Retention Verification

- **Audit Tables Present in Schema (`public`):** `audit_logs`, `audit_alerts`, `audit_rules`, `audit_seals`.
- **Immutability & Tamper Controls:** Order audit timeline, Manager PIN + reason requirement for void/refund, and immutable order line snapshots are enforced in backend services and verified by `test:phase1`–`test:phase6`.
- **Archival / Long-Term Retention Policy:** Cold archival to external object storage (e.g., S3/R2 Glacier) is an operational policy to be configured in the hosted environment alongside `infra/backup/backup-postgres.sh`.
