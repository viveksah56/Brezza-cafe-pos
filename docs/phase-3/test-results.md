# Phase 3 Test Results (`QA-P3-001`)

| Suite / Check | Command | Exit Code | Result |
|---|---|---:|---|
| Backend Build + Typecheck | `cd backend && npm run build && npm run typecheck` | `0` | Pass |
| Phase 1 Regression (`T01`) | `cd backend && npm run test:phase1` | `0` | `4/4` pass, `0` fail, `0` skipped |
| Phase 2 Regression (`T02`) | `cd backend && npm run test:phase2` | `0` | `6/6` pass, `0` fail, `0` skipped |
| Phase 3 Qualification (`QA-P3-001`) | `cd backend && npm run test:phase3` | `0` | `3/3` pass, `0` fail, `0` skipped |
| Frontend Build + ESLint (`T48`) | `cd frontend && npm run build && npm run lint` | `0` | Pass (`vite build` 295ms, `eslint .` 0 errors) |
| External Provider Live/Sandbox (`PAY-004`, `PAY-007`) | Adapter capability gate | `N/A` | `BLOCKED_EXTERNAL` (no official Fonepay/NEPALPAY merchant enrollment) |
| Physical ESC/POS Printer (`T42`) | Hardware check | `N/A` | `BLOCKED_EXTERNAL` (no physical printer attached) |
