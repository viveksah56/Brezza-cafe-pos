# BREZZA-FINAL-VERIFY-001 — Staging Deployment, Backup & Rollback Runbook

## 1. Pre-Deployment Gates
- Confirm Docker CLI & Docker Compose v2 are installed on the target Linux staging host (`docker version && docker compose version`). Local macOS container execution is `NOT_VERIFIED` due to missing Docker CLI.
- Provision managed PostgreSQL 18 (TLS required) with separate migration role and restricted non-superuser runtime role (`chiyapos_runtime`).
- Populate staging secrets from `.env.production.example` (never commit `.env`, `PAYMENT_ENCRYPTION_KEY`, or merchant secrets):
  - `FEATURE_DIGITAL_PAYMENTS_ENABLED=false` (keep unqualified live gateways disabled)
  - `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `PAYMENT_ENCRYPTION_KEY` (32+ bytes random)
  - `BACKUP_ENCRYPTION_KEY` & `BACKUP_HMAC_KEY` (independent keys for Encrypt-then-MAC)

## 2. Build, Migrate & Smoke Test
```bash
docker compose -f docker-compose.staging.yml build --no-cache
docker compose -f docker-compose.staging.yml run --rm backend npx prisma migrate deploy
docker compose -f docker-compose.staging.yml up -d
curl -fsS https://api.<staging-domain>/api/v1/health/ready
```

## 3. Encrypt-then-MAC Backup & Isolated Restore Verification
- Backup script (`infra/backup/backup-postgres.sh`) uses `AES-256-CBC` (PBKDF2 100k) + independent `HMAC-SHA256` tag verified before decryption.
- Local verification already confirmed wrong-key rejection, 1-byte tamper rejection, and `29.29 MB` restore parity in `2s`.
- **Mandatory Staging Gate (`EXT-09`):** Execute `infra/backup/restore-drill.sh` against an isolated staging database on the target host and verify row-count + financial-sum parity before pilot entry.

## 4. Rollback Procedure
1. Route ingress traffic to the previous immutable image digest.
2. Never run destructive `DROP` migrations during rollback; use additive forward-compatible Prisma migrations only.
3. Verify `GET /api/v1/health/ready` returns `200 OK` and check `GET /api/v1/payments/operations` for zero stuck intents.
