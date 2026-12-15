# 14 — Production Monitoring & Support

- Local liveness (`/health`), readiness (`/health/ready`, `503` draining on shutdown), structured JSON logs with correlation IDs, and `/payments/operations` telemetry are **LOCAL_VERIFIED**.
- Hosted Sentry ingestion, live alert delivery test, and on-call escalation remain **NOT_VERIFIED (`EXT-09`)** until staging/production hosting is provisioned.
