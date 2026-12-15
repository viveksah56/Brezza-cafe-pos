# 02 — Docker Qualification

## Static Configuration Audit (VERIFIED)
- **`backend/Dockerfile`:** Multi-stage `node:22-alpine`, `npm ci` + `npm ci --omit=dev` in runner, non-root user `chiyapos`, `EXPOSE 8000`, built-in `HEALTHCHECK` against `/api/v1/health`.
- **`frontend/Dockerfile`:** Multi-stage `node:22-alpine` → `nginx:1.27-alpine`, non-root user `nginx`, `EXPOSE 8080`, built-in `HEALTHCHECK` against `/healthz`.
- **`compose.production.yml`:**
  - `no-new-privileges:true`, explicit CPU/memory limits (`postgres` 2 CPU/2G, `backend` 1.5 CPU/1G, `frontend` 0.5 CPU/256M), bounded `json-file` log rotation (`20m × 5`), private `internal` bridge network, loopback-only ingress (`127.0.0.1:8080:8080`), explicit `migrate` profile requiring `MIGRATION_DATABASE_URL` (never auto-migrating on app start), and PostgreSQL ports never exposed publicly.

## Container Build & Runtime Execution (NOT_VERIFIED Locally)
- `docker` CLI is not installed on this macOS host; static configuration inspection does NOT constitute live container build/smoke/Trivy qualification. Execute `docker compose -f compose.production.yml build` and Trivy image scan on CI/staging runner with Docker installed.
