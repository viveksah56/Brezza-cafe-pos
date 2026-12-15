# 06 — Performance Results (Laboratory Measurements)

> **Scope Note:** All figures below are **laboratory measurements** collected on local macOS (`localhost:5173` / `localhost:8000` PostgreSQL) — NOT real-user production field telemetry (CrUX / RUM).

## Production Bundle Budgets (`frontend/dist/assets/`)
| Metric | Budget | Measured | Status |
|---|---|---|---|
| Initial Preloaded JS (Entry + Vendor) | `<= 300 KiB` gzip | **`225.93 KiB` gzip** | PASS |
| Initial + POS Terminal Route Chunk | `<= 300 KiB` gzip | **`244.55 KiB` gzip** (`+18.62 KiB`) | PASS |
| Total CSS | — | `41.72 KiB` gzip (`1` hashed bundle) | PASS |
| Route/Vendor Code Splitting | Lazy chunks | `175` hashed JS chunks | PASS |

## Laboratory Web Vitals (Chromium `1440×900`)
| Route | TTFB | LCP (Budget `<= 2500ms`) | CLS Before | CLS After (Budget `<= 0.1`) | Status |
|---|---:|---:|---:|---:|---|
| `/` | 18ms | `560ms` | `0.0000` | `0.0000` | PASS |
| `/owner` | 16ms | `460ms` | `0.0196` | `0.0196` | PASS |
| `/pos/terminal` | 42ms | `460ms` | **`0.7829` (FAIL)** | **`0.0647` (PASS)** | **FIXED (-91.7%)** |

- **CLS Defect Fixed (`PERF-CLS-001`):** Replaced single-line loading text in `frontend/src/features/pos/pages/pos-terminal-page.tsx` with a 12-tile skeleton grid (`min-h-[480px]`) and stabilized container `min-h-[620px]` / tablist `min-h-[44px]`.

## Laboratory Internal API Latency (`localhost:8000`)
| Endpoint | Samples | p50 | p95 | Budget | Status |
|---|---:|---:|---:|---:|---|
| `GET /api/v1/orders?limit=20` | 15 | 4.94ms | `8.01ms` | `<= 200ms` | PASS |
| `GET /api/v1/payments/transactions?page=1&limit=20` | 15 | 5.50ms | `12.95ms` | `<= 200ms` | PASS |
| `GET /api/v1/payments/operations` | 15 | 6.27ms | `14.12ms` | `<= 200ms` | PASS |
| `POST /api/v1/customers` (write) | 5 | 18.53ms | `24.15ms` | `<= 400ms` | PASS |
