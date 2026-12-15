# ChiyaPOS Phase 7 — Monitoring & Incident Runbook (`OPS-001`, `OPS-007`, `OPS-009`)

## Health & Readiness Probes
- **Liveness:** `GET /api/v1/health` -> `200` `{ status: "ok", version, uptimeSeconds }`.
- **Readiness:** `GET /api/v1/health/ready` -> `200` `{ status: "ready", checks: { database: { status: "up", latencyMs } } }` or `503` when draining or DB unreachable.
- **Nginx Static Liveness:** `GET /healthz` -> `200 ok`.

## Graceful Shutdown (`backend/src/server.ts`)
- Listens for `SIGTERM` and `SIGINT`.
- Immediately calls `markServerShuttingDown()` so `/api/v1/health/ready` returns `503` (`draining`) for load balancer deregistration.
- Closes HTTP server connections, disconnects Prisma/pg pool (`disconnectDb()`), and enforces `SHUTDOWN_TIMEOUT_MS` (default `10000` ms) before forced exit.

## Incident Triage Checklist
1. Check `/api/v1/health/ready` and `docker compose -f compose.production.yml ps`.
2. Inspect structured JSON logs (`requestId`, `tenantId`, `userId`, `errorCode`, `durationMs`).
3. If DB connection pool is saturated or migration failed, verify PostgreSQL health and roll back to previous container tag + encrypted backup if schema regression occurred.
