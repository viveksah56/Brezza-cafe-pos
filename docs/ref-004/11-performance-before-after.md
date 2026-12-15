# REF-004 — Performance Before & After

| Metric | Pre-REF-004 (REF-003) | Post-REF-004 Observed | Notes |
| :--- | ---: | ---: | :--- |
| Frontend `vite build` | `339 ms` | `297 ms` | `vite v8.4.1`, 3064 modules |
| `pos-terminal-page` gzip | `10.96 kB` | `10.96 kB` | Within `<= 300 KiB` initial JS budget |
| `index` main chunk gzip | `27.17 kB` | `27.20 kB` | Preserved |
| `react-vendor` gzip | `78.95 kB` | `78.95 kB` | Unchanged |
| `offline-vendor` gzip | `46.77 kB` | `46.77 kB` | Unchanged |
| `setup-page` gzip | `2.73 kB` | `3.47 kB` | Includes `useActionState` + Zod + `FormActionFeedback` |
| ESLint errors / warnings | `0 / 0` | `0 / 0` | React Compiler clean |
