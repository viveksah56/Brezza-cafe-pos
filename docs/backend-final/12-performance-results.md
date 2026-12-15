# 12 — Performance Results (Local Lab vs Hosted Production)

> **Scope Distinction:** All measurements below were executed locally against the compiled Node.js server (`localhost:8000`) and local PostgreSQL. They do **not** represent hosted production capacity. 15-minute load and 60-minute endurance tests (`k6` / hosted staging) remain `NOT_VERIFIED` on this host (`k6` is not installed).

## Live Local API Budget Verification
| Category | Endpoint | Samples | p50 | p95 | Budget | Status |
|---|---|---:|---:|---:|---:|---|
| Internal Read | `GET /api/v1/payments/transactions?page=1&limit=20` | 15 | 5.50ms | `12.95ms` | `<= 200ms` | PASS |
| Internal Read | `GET /api/v1/payments/operations` | 15 | 6.27ms | `14.12ms` | `<= 200ms` | PASS |
| Internal Write | `POST /api/v1/customers` | 5 | 18.53ms | `24.15ms` | `<= 400ms` | PASS |
| Dashboard API | `GET /api/v1/manager/dashboard` | 15 | 6.84ms | `24.96ms` | `<= 500ms` | PASS |
| Dashboard API | `GET /api/v1/payments/workspace/summary` | 15 | 10.64ms | `24.38ms` | `<= 500ms` | PASS |
| Report Export | `GET /api/v1/manager/export/operations.pdf` | 10 | 10.20ms | `56.85ms` | `<= 1,000ms` | PASS |

## Concurrent Local Burst (10 Workers × 20 Requests = 200 Requests)
- **Endpoint:** `GET /api/v1/payments/transactions?page=1&limit=20`
- **Throughput:** **`464.9 RPS`** (`0.43s` total)
- **Error Rate:** **`0%`** (`0/200` errors)
- **Latency:** `p50 = 17.69ms`, **`p95 = 39.98ms`**, `p99 = 44.94ms`
- **Historical Baseline Preserved:** Previously reported 20s local benchmark (`958 RPS`, `p95 2.31–24.40ms`, `4,487` payment records, `0%` errors) remains consistent with current single-process latency.
