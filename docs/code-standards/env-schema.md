# BREZZA-ENV-STANDARD-001 — Canonical Environment Variable Schema

Brezza uses **one single canonical root `.env` file** (`brezza-cafe-pos/.env`, mode `0600`, gitignored & dockerignored) for local development, and securely injected runtime variables for CI, staging, and production. No `.env.example`, `backend/.env`, `frontend/.env`, or `mobile/.env` files are maintained.

## Variable Reference (Names & Rules Only — Never Store Secrets Here)

| Group | Variable | Scope | Notes |
|---|---|---|---|
| **Application** | `NODE_ENV`, `APP_VERSION`, `APP_TIMEZONE`, `LOG_LEVEL`, `SHUTDOWN_TIMEOUT_MS` | Backend | `NODE_ENV`: `development \| test \| production`; `APP_TIMEZONE`: `Asia/Kathmandu` |
| **Frontend Public** | `VITE_API_URL`, `VITE_APP_NAME`, `VITE_SENTRY_DSN` | Browser (`VITE_*` only) | Exposed via `frontend/vite.config.ts` (`envDir: '..'`, `envPrefix: 'VITE_'`) & `frontend/src/lib/config/env.ts` |
| **Backend Server** | `PORT`, `TRUST_PROXY` | Backend | Default `8000`; `TRUST_PROXY="1"` behind Nginx |
| **PostgreSQL & Prisma** | `DATABASE_URL`, `MIGRATION_DATABASE_URL`, `DATABASE_POOL_MAX`, `DATABASE_CONNECT_TIMEOUT_MS`, `DATABASE_IDLE_TIMEOUT_MS`, `DATABASE_STATEMENT_TIMEOUT_MS` | Backend / Prisma | Runtime uses restricted `chiyapos_runtime`; migrations use separate `MIGRATION_DATABASE_URL` |
| **Auth, Cookies & Encryption** | `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `JWT_ACCESS_EXPIRES_IN`, `JWT_REFRESH_EXPIRES_IN`, `JWT_ISSUER`, `JWT_AUDIENCE`, `PIN_PEPPER`, `MERCHANT_SECRET_KEY` | Backend | Distinct `>= 32`-char secrets required in production; never exposed to browser |
| **CSRF & CORS** | `CORS_ORIGIN`, `FRONTEND_URL`, `RATE_LIMIT_FAIL_CLOSED_IN_PROD` | Backend | Explicit comma-separated origin allowlist; wildcard `*` rejected in production |
| **Feature & Safety Guards** | `ALLOW_UNSAFE_LOCAL_PRICING`, `ALLOW_UNVERIFIED_DIGITAL_SETTLEMENT`, `FEATURE_LOYALTY_ENABLED`, `FEATURE_OFFLINE_SYNC_ENABLED`, `FEATURE_DIGITAL_PAYMENTS_ENABLED`, `FEATURE_MULTI_OUTLET_ENABLED` | Backend | Unsafe bypass flags must be `false` in production (enforced by Zod `superRefine`) |
| **Observability** | `SENTRY_DSN`, `SENTRY_ENVIRONMENT`, `SENTRY_RELEASE` | Backend | Optional; never expose Sentry auth tokens in frontend bundles |
| **Backup & DR** | `BACKUP_PASSPHRASE`, `OFFHOST_SYNC_CMD` | Ops / Cron | Required only when executing `infra/backup/backup-postgres.sh` / `restore-drill.sh` |

## Cloudinary Image Storage (Optional in Local Dev; Required for Logo & Media Uploads)

| Variable | Required | Default | Description |
| :--- | :--- | :--- | :--- |
| `CLOUDINARY_CLOUD_NAME` | Optional | `""` | Cloudinary cloud name for signed tenant image uploads (`POST /api/v1/tenant/media/upload`) |
| `CLOUDINARY_API_KEY` | Optional | `""` | Cloudinary API key (backend-only, never exposed to frontend bundles) |
| `CLOUDINARY_API_SECRET` | Optional | `""` | Cloudinary API secret used for SHA-1 signed uploads (backend-only) |
| `CLOUDINARY_UPLOAD_FOLDER` | Optional | `brezza-cafe-pos` | Root Cloudinary folder prefix; tenant uploads are isolated under `<folder>/<tenantSlug>/<category>` |
