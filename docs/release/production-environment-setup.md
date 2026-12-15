# BREZZA-RELEASE-FIX-001 — Production Environment Deployment Handover

## 1. Exact Target-Host Deployment Sequence
```bash
# 1. Clone repo & create production environment file from template (never commit .env.production)
cp .env.production.example .env.production
# Fill required secrets: DATABASE_URL, MIGRATION_DATABASE_URL, JWT_ACCESS_SECRET,
# JWT_REFRESH_SECRET, MERCHANT_SECRETS_KEY, BACKUP_PASSPHRASE, CORS_ORIGIN, SENTRY_DSN

# 2. Run pre-migration encrypted backup (Encrypt-then-MAC AES-256-CBC + HMAC-SHA256)
DATABASE_URL="$MIGRATION_DATABASE_URL" BACKUP_PASSPHRASE="$BACKUP_PASSPHRASE" \
  ./infra/backup/backup-postgres.sh /var/backups/chiyapos

# 3. Build & start production containers (non-root, health checks, private DB network)
docker compose -f compose.production.yml up -d --build

# 4. Run safe additive Prisma migrations (NEVER prisma migrate reset or dev seeds)
docker compose -f compose.production.yml exec -T backend npx prisma migrate deploy

# 5. Verify health, readiness, security headers, and auth guard
API_BASE_URL="https://api.<domain>" ./scripts/health-check/verify-health.sh

# 6. Verify isolated restore drill on non-production drill database
ARCHIVE_PATH="/var/backups/chiyapos/<latest>.dump.enc" \
  TARGET_DATABASE_URL="$DRILL_DATABASE_URL" \
  BACKUP_PASSPHRASE="$BACKUP_PASSPHRASE" \
  ./infra/backup/restore-drill.sh
```

## 2. Emergency Rollback Command
```bash
# Roll back application containers to previous verified image digest without touching newer DB transactions
./scripts/rollback/rollback-release.sh <previous_image_tag_or_digest>
```
