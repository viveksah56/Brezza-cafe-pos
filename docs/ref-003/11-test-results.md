# REF-003 — Test Results

| Check | Command | Exit Code | Result |
| :--- | :--- | :--- | :--- |
| Frontend Lint & Build | `cd frontend && npm run lint && npm run build` | 0 | PASS (`0` errors, `0` warnings, `339ms`) |
| Backend Typecheck & Build | `cd backend && npm run typecheck && npm run build` | 0 | PASS |
| Backend Unit Tests (`pagination` + `search`) | `cd backend && npx tsx --test tests/unit/pagination.test.ts tests/unit/search.test.ts` | 0 | PASS (6/6) |
| Backend Phase 7 Readiness & Security | `cd backend && npm run test:phase7` | 0 | PASS (8/8) |
| PostgreSQL `EXPLAIN (ANALYZE, BUFFERS)` | `psql ... -c "EXPLAIN (ANALYZE, BUFFERS) ..."` | 0 | PASS (`0.586 ms` / `0.053 ms`) |
| Fake-timer Jest/Vitest Hook Unit Tests & Playwright E2E | — | — | DEFERRED (no Vitest/Playwright runner in `frontend/package.json`) |
