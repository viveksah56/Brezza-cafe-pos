# Production Deployment Runbook

- **Responsible Role:** Release Engineer / SRE
- **Related Script:** [deploy-production.sh](file:///Users/bibeksah/Documents/bibek-project/brezza-cafe-pos/scripts/deploy/deploy-production.sh)
- **Compose File:** [compose.production.yml](file:///Users/bibeksah/Documents/bibek-project/brezza-cafe-pos/compose.production.yml)

## Preconditions (Mandatory Gates)
1. Release commit/image digest passed CI (`.github/workflows/ci.yml` and `.github/workflows/security.yml`) and staging qualification.
2. Fresh encrypted PostgreSQL backup completed via `infra/backup/backup-postgres.sh` and SHA-256 verified.
3. Database migration reviewed for backward compatibility (expand-and-contract); never run `prisma migrate reset` or dev seeds in production.
4. Explicit deployment authorization recorded.

## Controlled Deployment Sequence
```bash
export BACKEND_IMAGE="ghcr.io/<org>/chiyapos-backend:<release-tag>"
export FRONTEND_IMAGE="ghcr.io/<org>/chiyapos-frontend:<release-tag>"
export MIGRATION_DATABASE_URL="postgresql://chiyapos_owner:<pw>@postgres:5432/chiyapos_prod"
export CONFIRM_BACKUP_VERIFIED=YES

./scripts/deploy/deploy-production.sh
```

## Verification
- Confirm `./scripts/health-check/verify-health.sh http://127.0.0.1:8080` passes all probes (`/api/v1/health/live`, `/startup`, `/ready`, `/healthz`, `X-Request-Id`, `Cache-Control: no-store`, `X-Content-Type-Options: nosniff`).
- Confirm SPA deep links (`/admin`, `/owner`, `/multi-outlet`, `/pos/terminal`, `/pos/kds`) return HTTP 200.
- Check structured JSON logs for unexpected 5xx spikes.

## Rollback & Escalation
If readiness fails or 5xx error rate exceeds 1% for 5 minutes, execute [rollback.md](file:///Users/bibeksah/Documents/bibek-project/brezza-cafe-pos/docs/runbooks/rollback.md) immediately and page the on-call SRE lead.
