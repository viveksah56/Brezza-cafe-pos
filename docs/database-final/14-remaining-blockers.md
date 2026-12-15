# 14 — Remaining Tasks & External Blockers

## Recommended Internal Hardening (Non-Blocking for Local)
1. **Financial Child FK Delete Policy:** Plan a reviewed expand-contract migration to transition financial child table FKs (`payments`, `refunds`, `cafe_orders`, `subscription_invoices`) from `ON DELETE CASCADE` to `ON DELETE RESTRICT` once test-teardown helpers are updated.

## External Blockers
1. **Hosted Staging & Production PostgreSQL (`EXT-01`–`EXT-02`):** Provision managed PostgreSQL with separate migration vs `chiyapos_runtime` roles and TLS (`sslmode=verify-full`).
2. **Off-Host Encrypted Backup Replication & WAL PITR Drill (`EXT-03`):** Configure encrypted off-host storage (`OFFHOST_SYNC_CMD` / managed WAL archiving) and execute an isolated PITR recovery drill to target timestamp.
3. **Production Load & `pg_stat_statements` Profiling (`EXT-07`):** Enable `pg_stat_statements` and execute 15-min/60-min sustained `k6` workloads on staging.
