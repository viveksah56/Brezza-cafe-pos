# REF-002 — Performance Before & After

| Metric | Phase 7 Pre-REF-002 Baseline | Post-REF-002 Observed | Notes |
| :--- | ---: | ---: | :--- |
| Frontend `vite build` time | `362 ms` | `308 ms` | `vite v8.4.1`, 3060 modules |
| `pos-terminal-page` gzip | `10.94 kB` | `10.96 kB` | Within `<= 300 KiB` initial JS budget |
| `index` main chunk gzip | `27.15 kB` | `27.18 kB` | Preserved |
| `react-vendor` gzip | `78.95 kB` | `78.95 kB` | Unchanged |
| `offline-vendor` gzip | `46.77 kB` | `46.77 kB` | Unchanged |
| `data-vendor` gzip | `34.52 kB` | `34.52 kB` | Unchanged |
| ESLint errors / warnings | `0` errors | `0` errors, `0` warnings | Zero React Compiler warnings |

- **Field Core Web Vitals (`LCP`, `INP`, `CLS`, Lighthouse):** `DEFERRED` (laboratory Lighthouse / staging RUM not executed in headless CLI).
