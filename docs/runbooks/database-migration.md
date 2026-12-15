# Database Migration Runbook

- **Symptoms:** Pending Prisma migrations prior to release, or migration failure during `prisma migrate deploy`.
- **Impact:** Schema drift or blocked deployment.
- **Responsible Role:** Database Administrator / Backend Lead

## Safe Execution Procedure
1. Take and verify a fresh encrypted backup (`infra/backup/backup-postgres.sh`).
2. Inspect pending migrations under `backend/prisma/migrations/` to verify:
   - Expand-and-contract pattern (no destructive column drops while previous app version is live).
   - `FORCE ROW LEVEL SECURITY` and tenant-scoped policies preserved on all tenant-owned tables.
   - Integer paisa (`BigInt`) financial columns preserved.
3. Run the one-shot migration runner using the dedicated `MIGRATION_DATABASE_URL` (`chiyapos_owner`, never `chiyapos_runtime`):
   ```bash
   docker compose -f compose.production.yml --profile migrate run --rm migrate
   ```

## Failure Recovery
- Do **not** run `prisma migrate reset`.
- Inspect `_prisma_migrations` for failed migration state (`finished_at IS NULL`).
- Fix the failed DDL forward or restore from the pre-migration encrypted backup into an isolated instance first before any production cutover.

## Verification
- `npx prisma migrate status` reports database schema up to date.
- Verify `chiyapos_runtime` retains `rolsuper = false` and `rolbypassrls = false`, and all tenant tables retain `FORCE ROW LEVEL SECURITY`.
