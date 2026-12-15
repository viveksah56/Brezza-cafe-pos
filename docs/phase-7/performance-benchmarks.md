# ChiyaPOS Phase 7 — Performance Benchmarks (`PERF-001`, `PERF-002`)

## Frontend Production Build (`vite v8.4.1`)
- Build time: `362ms` (`tsc -b && vite build`).
- Key chunk sizes:
  - `pos-terminal-page-*.js`: `42.77 kB` (`10.94 kB` gzip)
  - `react-vendor-*.js`: `248.60 kB` (`78.95 kB` gzip)
  - `offline-vendor-*.js`: `148.17 kB` (`46.77 kB` gzip)
  - `data-vendor-*.js`: `102.18 kB` (`34.52 kB` gzip)
  - `index-*.css`: `272.50 kB` (`40.52 kB` gzip)

## Backend Readiness & API Latency
- `GET /api/v1/health` (liveness): `0–3ms` in integration run.
- `GET /api/v1/health/ready` (`SELECT 1` DB check): `63–95ms` cold pool, sub-5ms warm.

## External Load Testing (`k6` / Staging)
- **Status:** `DEFERRED` — `k6` multi-VU load testing against a hosted staging environment requires staging infrastructure provisioning.
