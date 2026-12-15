# PROD-QUALIFICATION-001 — Database, RLS, Encrypted Backup & Isolated Restore Drill

## 1. PostgreSQL Role & RLS Verification (`PROD-008`, `PROD-011`)
- **Local PostgreSQL Version:** `18.6 (Homebrew)`
- **Restricted Runtime Role (`chiyapos_runtime`):** Verified via `pg_roles` and `test:phase7`:
  - `rolsuper = false`, `rolbypassrls = false`, `rolcreaterole = false`, `rolcreatedb = false`.
- **Row-Level Security:** `89` tables in `public` schema verified with both `relrowsecurity = true` AND `relforcerowsecurity = true` (`FORCE ROW LEVEL SECURITY`).
- **Note for Local Dev:** Local `backend/.env` currently uses the macOS developer role (`bibeksah`), while `test:phase2..7` and production templates enforce `chiyapos_runtime`. Production MUST use `chiyapos_runtime` for `DATABASE_URL` and `chiyapos_owner` exclusively for `MIGRATION_DATABASE_URL`.

## 2. Executed Encrypted Backup & Isolated Restore Drill (`PROD-023`, `PROD-025`)
- **Timestamp (UTC):** `2026-12-13T20:56:25Z`
- **Backup Script:** [infra/backup/backup-postgres.sh](file:///Users/bibeksah/Documents/bibek-project/brezza-cafe-pos/infra/backup/backup-postgres.sh)
- **Restore Script:** [infra/backup/restore-drill.sh](file:///Users/bibeksah/Documents/bibek-project/brezza-cafe-pos/infra/backup/restore-drill.sh)
- **Encryption:** `AES-256-CBC` with `PBKDF2` (`100,000` iterations, random salt, passphrase via `BACKUP_PASSPHRASE` env var — never stored with archive).
- **Archive Size:** `29,276,864 bytes` (`~27.9 MiB`)
- **Backup Duration:** `2s`
- **SHA-256 Integrity Check:** `OK`
- **Isolated Target Database:** `chiyapos_restore_drill_tmp` (created fresh, verified, then dropped cleanly).
- **Restore Duration:** `3s` (well within 4-hour RTO target for this dataset size).

### Exact Row-Count & RLS Parity Verification
| Metric | Source DB | Restored Drill DB | Parity |
|---|---|---|---|
| Applied Prisma Migrations | 7 | 7 | PASS |
| `tenants` | 105 | 105 | PASS |
| `outlets` | 187 | 187 | PASS |
| `cafe_orders` | 20,113 | 20,113 | PASS |
| `payments` | 18,011 | 18,011 | PASS |
| `inventory_effects` | 1,289 | 1,289 | PASS |
| `customer_credit_ledger_entries` (Udharo) | 5,395 | 5,395 | PASS |
| `audit_logs` | 100,628 | 100,628 | PASS |
| Tables with `FORCE ROW LEVEL SECURITY` | 89 | 89 | PASS |

## 3. Point-in-Time Recovery (`PROD-024`) & Off-Host Storage
- `backup-postgres.sh` supports `OFFHOST_SYNC_CMD` for automated off-host replication (S3/R2/Backblaze) and writes `*.sha256` + `*.meta.json`.
- **Gap (External):** Daily `pg_dump` alone does NOT satisfy the `< 15 minute` RPO target. Commercial production requires managed PostgreSQL continuous WAL archiving / PITR and an off-host private bucket with separate key management.
