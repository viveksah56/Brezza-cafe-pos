# 01 — Infrastructure Baseline

- **Workspace Git State:** `NOT_A_GIT_REPO` (confirmed via `git rev-parse --is-inside-work-tree`).
- **Host CLI Versions:**
  - `node`: `v26.12.1` | `npm`: `12.2.1`
  - `psql` / `pg_dump`: `PostgreSQL 18.6 (Homebrew)`
  - `openssl`: `OpenSSL 4.1.0`
  - `git`: `2.54.0`
  - `docker`: `NOT_INSTALLED`
  - `k6`: `NOT_INSTALLED`
  - `nginx`: `NOT_INSTALLED`
- **Verified Infrastructure Assets:**
  - Docker: `backend/Dockerfile`, `frontend/Dockerfile`, `compose.production.yml`, `docker-compose.staging.yml`, `docker-compose.yml`
  - Nginx: `frontend/nginx.conf`, `infra/nginx/default.conf`, `infra/nginx/templates/tls-production.conf.template`
  - CI/CD: `.github/workflows/ci.yml`, `.github/workflows/deploy-production.yml`, `.github/workflows/security.yml`
  - Backup/DR: `infra/backup/backup-postgres.sh`, `infra/backup/restore-drill.sh`
  - Env Templates: `.env.production.example`, `.env.staging.example`, `backend/.env.example`, `backend/.env.production.example`, `frontend/.env.example`, `frontend/.env.production.example`
