# Backup & Restore Verification (`23-backup-restore-verification.md`)

- **Backup Script:** `infra/backup/backup-postgres.sh` (custom-format `pg_dump --no-owner --no-acl` piped through `openssl enc -aes-256-cbc -pbkdf2 -salt`, plus SHA-256 checksum).
- **Restore Script:** `infra/backup/restore-drill.sh` (verifies `.sha256` checksum, decrypts via `openssl`, restores via `pg_restore --clean --if-exists --no-owner --no-acl`, verifies `tenants` and `cafe_orders` counts).
- **Isolated Local Drill Executed (`2026-12-07`):**
  - Target scratch DB: `cafe_pos_restore_drill` (created fresh, restored, verified, then dropped; scratch archive removed).
  - Finding: `DATABASE_URL` in `backend/.env` includes Prisma's `?schema=public` query parameter, which `pg_dump`/`psql` reject; stripping `?schema=...` before invoking the CLI scripts succeeded cleanly.
  - Verified post-restore counts: `tenant_count = 1`, `order_count = 9`, `RESTORED_FORCE_RLS_TABLES = 87` (`100%` of tenant-owned tables preserved `FORCE ROW LEVEL SECURITY`).
  - Status: `COMPLETE_VERIFIED` locally; target staging DB restoration drill remains `EXTERNAL_BLOCKER`.
