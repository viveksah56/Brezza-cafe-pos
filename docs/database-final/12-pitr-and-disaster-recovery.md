# 12 — Point-in-Time Recovery (PITR) & Disaster Recovery

- **Status:** **NOT_VERIFIED / EXTERNAL_BLOCKER** for hosted WAL-based PITR.
- **Honest Qualification:** The local `pg_dump` + Encrypt-then-MAC restore drill verifies logical backup integrity and schema/RLS restoration (`1s`), **not** continuous WAL archiving / PITR.
- **Target Objectives (Pending Hosted Managed PostgreSQL):** `RPO <= 15 minutes`, `RTO <= 2 hours` via managed PostgreSQL automated base backups + encrypted continuous WAL archiving and an isolated target-time PITR drill on staging.
