#!/usr/bin/env bash
set -euo pipefail

# ChiyaPOS Health & Security Header Verification Script
# Usage: ./scripts/health-check/verify-health.sh [BASE_URL] [--backend-only]

BASE_URL="${1:-http://127.0.0.1:8000}"
MODE="${2:-full}"
RETRIES="${HEALTH_RETRIES:-15}"
SLEEP_SEC="${HEALTH_SLEEP_SEC:-2}"

check_url() {
  local url="$1"
  local label="$2"
  for i in $(seq 1 "$RETRIES"); do
    if curl -fsS --max-time 5 "$url" >/dev/null 2>&1; then
      echo "PASS: ${label} (${url})"
      return 0
    fi
    sleep "$SLEEP_SEC"
  done
  echo "FAIL: ${label} (${url}) did not become healthy after ${RETRIES} attempts" >&2
  return 1
}

check_url "${BASE_URL}/api/v1/health/live" "Liveness (/api/v1/health/live)"
check_url "${BASE_URL}/api/v1/health/startup" "Startup (/api/v1/health/startup)"
check_url "${BASE_URL}/api/v1/health/ready" "Readiness (/api/v1/health/ready)"

HEADERS="$(curl -sS -D - -o /dev/null --max-time 5 "${BASE_URL}/api/v1/health/ready")"
echo "$HEADERS" | grep -qi "x-request-id:" && echo "PASS: X-Request-Id header present" || { echo "FAIL: Missing X-Request-Id" >&2; exit 1; }
echo "$HEADERS" | grep -qi "cache-control:.*no-store" && echo "PASS: Cache-Control: no-store present" || { echo "FAIL: Missing Cache-Control: no-store" >&2; exit 1; }
echo "$HEADERS" | grep -qi "x-content-type-options:.*nosniff" && echo "PASS: X-Content-Type-Options: nosniff present" || { echo "FAIL: Missing nosniff" >&2; exit 1; }

if [[ "$MODE" != "--backend-only" ]]; then
  if curl -fsS --max-time 5 "${BASE_URL}/healthz" >/dev/null 2>&1; then
    echo "PASS: Edge Nginx healthz (${BASE_URL}/healthz)"
  fi
fi

echo "All health and header checks passed."
