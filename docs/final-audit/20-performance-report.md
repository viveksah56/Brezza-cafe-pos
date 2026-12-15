# Performance Report (`20-performance-report.md`)

## Measured Production Bundle Sizes (`frontend/dist/assets`)
- `pos-terminal-page-*.js` (gzipped): **10.69 kB** (baseline: `10.95 kB`)
- `index-*.js` (gzipped): **26.31 kB** (baseline: `27.15 kB`)
- Production Vite build time: **294 ms** (`3,065` modules transformed)

## Measured Local API Latency (`http://localhost:8000/api/v1/health`, 40 samples)
- `p50`: **0.16 ms**
- `p95`: **0.59 ms** (budget: `<= 200 ms`)
- `p99`: **7.22 ms**

## Environment Limitations
- `k6` is not installed on this host (`NO_K6`); high-concurrency external load/endurance tests and Lighthouse field measurements remain unexecuted locally.
