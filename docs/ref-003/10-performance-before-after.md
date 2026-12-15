# REF-003 — Performance Before & After

| Metric | Baseline (Pre-REF-003) | Post-REF-003 Observed | Notes |
| :--- | ---: | ---: | :--- |
| Frontend `vite build` | `308 ms` | `339 ms` | `vite v8.4.1`, 3061 modules |
| `pos-terminal-page` gzip | `10.96 kB` | `10.96 kB` | Within `<= 300 KiB` initial JS budget |
| `index` main chunk gzip | `27.18 kB` | `27.17 kB` | Preserved |
| `react-vendor` gzip | `78.95 kB` | `78.95 kB` | Unchanged |
| `offline-vendor` gzip | `46.77 kB` | `46.77 kB` | Unchanged |
| PostgreSQL `menu_items` search | — | `0.586 ms` | `EXPLAIN (ANALYZE, BUFFERS)` Index Scan |
| PostgreSQL `customers` search | — | `0.053 ms` | `EXPLAIN (ANALYZE, BUFFERS)` |
| ESLint errors / warnings | `0 / 0` | `0 / 0` | React Compiler clean |
