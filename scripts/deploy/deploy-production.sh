#!/usr/bin/env bash
set -euo pipefail

# ChiyaPOS Controlled Production Deployment Script
# Enforces: Config validation -> Backup gate -> Migration -> Backend ready -> Frontend -> Smoke check
# Usage: CONFIRM_BACKUP_VERIFIED=YES BACKEND_IMAGE=... FRONTEND_IMAGE=... ./scripts/deploy/deploy-production.sh

COMPOSE_FILE="${COMPOSE_FILE:-compose.production.yml}"

if [[ "${CONFIRM_BACKUP_VERIFIED:-}" != "YES" ]]; then
  echo "ERROR: Set CONFIRM_BACKUP_VERIFIED=YES after verifying a fresh encrypted backup." >&2
  exit 1
fi

if [[ ! -f "./.env" ]]; then
  echo "ERROR: ./.env is missing." >&2
  exit 1
fi

echo "[1/7] Validating Docker Compose configuration..."
docker compose -f "$COMPOSE_FILE" config --quiet

echo "[2/7] Pulling or building immutable release images..."
docker compose -f "$COMPOSE_FILE" pull --ignore-pull-failures || true

echo "[3/7] Ensuring PostgreSQL dependency is healthy..."
docker compose -f "$COMPOSE_FILE" up -d postgres

echo "[4/7] Running explicit Prisma production migrations (one-shot, no seed)..."
docker compose -f "$COMPOSE_FILE" --profile migrate run --rm migrate

echo "[5/7] Starting backend service and waiting for readiness..."
docker compose -f "$COMPOSE_FILE" up -d --no-deps backend
./scripts/health-check/verify-health.sh "${BACKEND_HEALTH_URL:-http://127.0.0.1:8000}" --backend-only

echo "[6/7] Updating frontend/Nginx edge service..."
docker compose -f "$COMPOSE_FILE" up -d --no-deps frontend

echo "[7/7] Executing post-deploy smoke verification..."
./scripts/health-check/verify-health.sh "${FRONTEND_HEALTH_URL:-http://127.0.0.1:8080}"

echo "Production deployment completed and verified."
