# Encrypted Backup, Restore Drill & Point-in-Time Recovery (PITR) Runbook

- **Symptoms:** Scheduled backup failure, stale backup alert, accidental data corruption, or database host loss.
- **Impact:** SEV-1 (data durability risk) if backups fail; SEV-1 during disaster recovery.
- **Responsible Role:** SRE / Database Administrator
- **Scripts:** [backup-postgres.sh](file:///Users/bibeksah/Documents/bibek-project/brezza-cafe-pos/infra/backup/backup-postgres.sh), [restore-drill.sh](file:///Users/bibeksah/Documents/bibek-project/brezza-cafe-pos/infra/backup/restore-drill.sh)

## Recovery Objectives
- **Target RPO:** < 15 minutes (requires managed PostgreSQL continuous WAL archiving / PITR; daily `pg_dump` alone achieves 24h RPO).
- **Target RTO:** < 4 hours.

## Encrypted Off-Host Backup
```bash
DATABASE_URL="postgresql://chiyapos_backup:<pw>@<host>:5432/chiyapos_prod" \
BACKUP_PASSPHRASE="<from-secrets-manager>" \
OFFHOST_SYNC_CMD="aws s3 cp {ARCHIVE} s3://<private-bucket>/chiyapos-backups/" \
./infra/backup/backup-postgres.sh /var/backups/chiyapos
```
- Never store `BACKUP_PASSPHRASE` in the same storage bucket or server as the `.dump.enc` archive.

## Non-Destructive Restore Drill (Isolated DB Only)
```bash
ARCHIVE_PATH="/var/backups/chiyapos/chiyapos_<timestamp>.dump.enc" \
TARGET_DATABASE_URL="postgresql://<drill-user>:<pw>@<isolated-host>:5432/chiyapos_restore_drill" \
BACKUP_PASSPHRASE="<from-secrets-manager>" \
./infra/backup/restore-drill.sh
```
- `restore-drill.sh` refuses target URLs containing `prod` unless `ALLOW_NON_DRILL_RESTORE=true` is explicitly set.
- Verifies SHA-256 checksum, decrypts AES-256-CBC (PBKDF2 100k iterations), restores, and validates counts for `_prisma_migrations`, `tenants`, `outlets`, `cafe_orders`, `payments`, `inventory_effects`, `customer_credit_ledger_entries`, `audit_logs`, and `FORCE ROW LEVEL SECURITY` table count.

## Point-in-Time Recovery (PITR)
- For commercial production, enable continuous WAL archiving (`archive_mode = on`, `wal_level = replica`) or managed PostgreSQL automated PITR (e.g., RDS/Cloud SQL/Neon/Managed Postgres) to meet the < 15-minute RPO target.
- Unsynchronized offline POS browser orders (IndexedDB outbox) live on client devices and recover via idempotent `/api/v1/sync` once connectivity resumes.
