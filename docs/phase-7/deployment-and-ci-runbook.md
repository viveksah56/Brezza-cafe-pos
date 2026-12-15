# ChiyaPOS Phase 7 — Deployment & CI Runbook (`OPS-002`, `OPS-004`)

## Containerized Production Topology (`compose.production.yml`)
1. `postgres` (`postgres:17-alpine`): persistent `pg_data` volume, `pg_isready` healthcheck.
2. `backend` (`backend/Dockerfile`): multi-stage Node 22 Alpine build (`prisma generate` + `tsc` + `tsc-alias`), non-root `chiyapos` user, `CMD ["node", "dist/src/server.js"]`, healthcheck on `/api/v1/health/ready`.
3. `frontend` (`frontend/Dockerfile` + `infra/nginx/default.conf`): Vite static build served by `nginx:1.27-alpine` on port `8080`, proxying `/api/` to `backend:3000`, immutable caching on `/assets/`, and `/healthz` liveness probe.

## CI Pipeline (`.github/workflows/ci.yml`)
- `backend-verify`: PostgreSQL 17 service, `prisma generate && prisma migrate deploy`, `npm run typecheck && npm run build`, and `test:phase1`–`test:phase7`.
- `frontend-verify`: `npm run lint && npm run build`.
- `security-audit`: `npm audit --audit-level=high` for backend and frontend.

## Hosted DNS / TLS
- **Status:** `BLOCKED` (External) — Production domain DNS records and TLS termination (Caddy/Cloudflare/ALB) must be provisioned by infrastructure operators prior to go-live.
