# Deployment Rollback Runbook

- **Symptoms:** Elevated 5xx errors, failed readiness probes, broken checkout/auth flow, or regression detected post-release.
- **Impact:** SEV-1 / SEV-2 depending on POS availability.
- **Responsible Role:** Release Engineer / On-Call SRE
- **Script:** [rollback-release.sh](file:///Users/bibeksah/Documents/bibek-project/brezza-cafe-pos/scripts/rollback/rollback-release.sh)

## Safeguards
- **NEVER** execute `prisma migrate reset` or destructive down-migrations in production.
- Confirm the previous container image pair is schema-compatible and offline-sync-compatible with the currently applied database migrations.

## Safe Recovery Steps
```bash
export PREVIOUS_BACKEND_IMAGE="ghcr.io/<org>/chiyapos-backend:<prev-tag>"
export PREVIOUS_FRONTEND_IMAGE="ghcr.io/<org>/chiyapos-frontend:<prev-tag>"
./scripts/rollback/rollback-release.sh
```

## Verification
1. `./scripts/health-check/verify-health.sh http://127.0.0.1:8080` reports all checks PASS.
2. Verify an offline device with pending outbox transactions synchronizes idempotently without duplicate orders/payments.
3. Record exact recovery duration (RTO) and open a post-incident review.

## Escalation
If schema incompatibility prevents image rollback, place the edge into maintenance mode, escalate to Database Administrator + Engineering Lead, and evaluate point-in-time recovery per [backup-and-restore.md](file:///Users/bibeksah/Documents/bibek-project/brezza-cafe-pos/docs/runbooks/backup-and-restore.md).
