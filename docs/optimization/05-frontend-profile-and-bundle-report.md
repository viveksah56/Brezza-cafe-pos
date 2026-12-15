# OPT-006 / OPT-007 — Frontend Profile & Bundle Report

- **Optimization Applied (`frontend/vite.config.ts`):** Isolated `dexie`, `i18next`, and `react-i18next` into `offline-vendor` alongside `react-vendor` and `data-vendor`.
- **Measured Before vs After (`npm run build`):**
  - `pos-terminal-page`: **140.46 kB (41.97 kB gzip)** -> **42.77 kB (10.95 kB gzip)** (**-73.9% gzip**)
  - `index` entry chunk: **128.39 kB (42.98 kB gzip)** -> **77.91 kB (27.15 kB gzip)** (**-36.8% gzip**)
  - `offline-vendor`: **148.17 kB (46.77 kB gzip)** (long-lived cacheable vendor chunk)
  - `react-vendor`: **248.60 kB (78.95 kB gzip)**
  - `data-vendor`: **102.18 kB (34.52 kB gzip)**
- **Initial POS Gzip Budget (`<= 300 KiB`):** `27.15 + 10.95 + 78.95 + 34.52 + 46.77 = 198.34 KiB` total gzip (within 300 KiB budget).
