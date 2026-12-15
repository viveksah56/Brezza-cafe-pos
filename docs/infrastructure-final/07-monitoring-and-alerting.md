# 07 — Health Checks, Monitoring & Alerting

- **Distinct Liveness & Readiness Verified (`phase7-production-readiness.test.ts` + live probes):**
  - `GET /health` & `GET /api/v1/health` → `HTTP 200` (`ok`)
  - `GET /health/ready` & `GET /api/v1/health/ready` → `HTTP 200` (`ready`, live PostgreSQL check) and transitions to `HTTP 503` during graceful shutdown (`OPS-007`).
- **Structured Logging:** JSON logs with correlation IDs (`requestId`, `tenantId`, `userId`, `durationMs`) and secret redaction.
- **Hosted Sentry & Alert Delivery:** **NOT_VERIFIED / EXTERNAL_BLOCKER** — requires configured hosted Sentry DSN and an actual test alert delivery in staging/production before marking verified.
