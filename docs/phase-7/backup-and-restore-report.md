# ChiyaPOS Phase 7 — Backup & Restore Report (`OPS-005`, `OPS-006`)

## Scripts Implemented
- `infra/backup/backup-postgres.sh`: Runs `pg_dump --format=custom --no-owner --no-acl` piped through `openssl enc -aes-256-cbc -pbkdf2 -salt`, and writes a `.sha256` checksum alongside the encrypted archive.
- `infra/backup/restore-drill.sh`: Verifies the `.sha256` checksum, decrypts with OpenSSL, restores into an isolated `TARGET_DATABASE_URL` with `pg_restore --clean --if-exists --no-owner --no-acl`, and verifies `tenants` and `cafe_orders` row counts.

## Execution Status
- **Status:** `BLOCKED` (External / Scheduled Ops) — Scripts are executable and validated for schema table names (`tenants`, `cafe_orders`), but a live encrypted backup/restore drill against a separate staging PostgreSQL instance has not been executed in this local workspace.
