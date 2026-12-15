#!/usr/bin/env bash
set -euo pipefail

# ChiyaPOS Safe Application Rollback Script
# Rolls back to a previously qualified schema-compatible container image pair.
# NEVER executes destructive `prisma migrate reset`.
# Usage: PREVIOUS_BACKEND_IMAGE=... PREVIOUS_FRONTEND_IMAGE=... ./scripts/rollback/rollback-release.sh

COMPOSE_FILE="${COMPOSE_FILE:-compose.production.yml}"

if [[ -z "${PREVIOUS_BACKEND_IMAGE:-}" ]] || [[ -z "${PREVIOUS_FRONTEND_IMAGE:-}" ]]; then
  echo "ERROR: PREVIOUS_BACKEND_IMAGE and PREVIOUS_FRONTEND_IMAGE are required." >&2
  exit 1
fi

START_EPOCH="$(date +%s)"
echo "[1/4] Validating rollback target images..."
export BACKEND_IMAGE="$PREVIOUS_BACKEND_IMAGE"
export FRONTEND_IMAGE="$PREVIOUS_FRONTEND_IMAGE"
docker compose -f "$COMPOSE_FILE" config --quiet

echo "[2/4] Rolling back backend container to ${BACKEND_IMAGE}..."
docker compose -f "$COMPOSE_FILE" up -d --no-deps --no-build backend

echo "[3/4] Rolling back frontend container to ${FRONTEND_IMAGE}..."
docker compose -f "$COMPOSE_FILE" up -d --no-deps --no-build frontend

echo "[4/4] Verifying post-rollback health endpoints..."
./scripts/health-check/verify-health.sh "${FRONTEND_HEALTH_URL:-http://127.0.0.1:8080}"

END_EPOCH="$(date +%s)"
echo "Rollback completed successfully in $((END_EPOCH - START_EPOCH))s."
