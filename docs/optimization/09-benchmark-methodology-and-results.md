# OPT-018 — Benchmark Methodology & Results

## Environment
- Local macOS host, Node.js + Express 5 (`dist/src/server.js`), PostgreSQL 16 (`chiyapos_runtime` with `FORCE ROW LEVEL SECURITY`), authenticated owner session (`owner@gmail.com`), `n = 50` sequential requests per endpoint.

## Measured Latency (Zero Errors)
| Endpoint | Requests | Errors | p50 | p95 | p99 | Budget (`p95 <= 200ms`) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `GET /api/v1/health` | 50 | 0 | 0.29 ms | 0.95 ms | 2.22 ms | PASS |
| `GET /api/v1/outlets/hq-summary` | 50 | 0 | 4.40 ms | 18.20 ms | 33.51 ms | PASS |
| `GET /api/v1/customers` | 50 | 0 | 2.82 ms | 4.69 ms | 9.44 ms | PASS |
| `GET /api/v1/sync/bootstrap` | 50 | 0 | 3.25 ms | 3.63 ms | 10.37 ms | PASS |

*Field Real-User Monitoring (p75 LCP/INP/CLS) is marked unavailable prior to production traffic.*
