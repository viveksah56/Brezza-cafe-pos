# REF-002 — Bundle Analysis

- **Build Output (`cd frontend && npm run build`):**
  - `dist/assets/react-vendor-DYOf0MB7.js`: `248.60 kB` (`78.95 kB` gzip)
  - `dist/assets/offline-vendor-m9HY5Ktp.js`: `148.17 kB` (`46.77 kB` gzip)
  - `dist/assets/login-page-BEiChSZK.js`: `135.62 kB` (`42.59 kB` gzip)
  - `dist/assets/data-vendor-gpyVaTpZ.js`: `102.18 kB` (`34.52 kB` gzip)
  - `dist/assets/index-CTiO9B4U.js`: `77.96 kB` (`27.18 kB` gzip)
  - `dist/assets/pos-terminal-page-D_b51QWl.js`: `42.80 kB` (`10.96 kB` gzip)
  - `dist/assets/audit-security-page-CEdzaSmb.js`: `32.68 kB` (`9.21 kB` gzip)
  - `dist/assets/index-D8baaSRm.css`: `273.24 kB` (`40.62 kB` gzip)
- **Tree-Shaking & Zero-Bloat Decision:** `DataTable<TData>` was implemented without `@tanstack/react-table` v9 runtime overhead, avoiding React Compiler incompatibility warnings and keeping bundle growth near zero.
