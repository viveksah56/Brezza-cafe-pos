# 11 — Workers, Recovery & Lifecycle Management

- **Payment Recovery & Circuit Breakers:** Verified bounded exponential backoff with jitter, failure classification (customer cancel vs merchant config vs transport timeout), circuit breaker `CLOSED → OPEN → HALF_OPEN → CLOSED`, and non-destructive retry exhaustion (`payment-orchestration.test.ts`).
- **Health, Readiness & Graceful Shutdown (`phase7-production-readiness.test.ts` — PASS):**
  - `GET /health` returns liveness (`HTTP 200`, `status: "ok"`).
  - `GET /health/ready` verifies live PostgreSQL connectivity (`HTTP 200`, `status: "ready"`).
  - `OPS-007` verifies readiness transitions to `HTTP 503` draining when graceful shutdown begins.
- **Observability Note:** Structured JSON logging with correlation IDs (`requestId`, `tenantId`, `userId`, `durationMs`) is active; hosted Sentry ingestion and external alert delivery remain `NOT_VERIFIED` until hosted staging/production DSNs are configured.
