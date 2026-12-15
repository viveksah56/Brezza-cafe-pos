# Test Results (`24-test-results.md`)

| Suite | Command | Exit Code | Passed / Executed |
|---|---|---|---|
| Full Cross-Browser Playwright Suite (`all-routes.spec.ts`, `fe-integration.spec.ts`, `deep-dialogs-and-negative.spec.ts`, `role-logins.spec.ts`) across Chromium, Firefox & WebKit | `cd frontend && npx playwright test tests/responsive/all-routes.spec.ts tests/e2e/fe-integration.spec.ts tests/e2e/deep-dialogs-and-negative.spec.ts tests/responsive/role-logins.spec.ts` | 0 | `57/57` (`9.2m`, post-final-edit) |
| Frontend Lint & Production Build | `cd frontend && npm run lint && npm run build` | 0 | `0` errors, `0` warnings, Vite `294ms` |
| Backend Typecheck & Build | `cd backend && npm run typecheck && npm run build` | 0 | PASS (Prisma 7.10.1 + `tsc`) |
| Backend Unit Tests (`pagination`, `search`) | `cd backend && npx tsx --test tests/unit/pagination.test.ts tests/unit/search.test.ts` | 0 | `6/6` |
| Backend Phase 1 (`phase1-foundation`) | `cd backend && npm run test:phase1` | 0 | `4/4` |
| Backend Phase 2 (`phase2-orders`) | `cd backend && npm run test:phase2` | 0 | `6/6` |
| Backend Phase 3 (`phase3-payments`) | `cd backend && npm run test:phase3` | 0 | `3/3` |
| Backend Phase 5 (`phase5-inventory`) | `cd backend && npm run test:phase5` | 0 | `3/3` |
| Backend Phase 6 (`phase6-crm-offline`) | `cd backend && npm run test:phase6` | 0 | `3/3` |
| Backend Phase 7 (`phase7-production-readiness`) | `cd backend && npm run test:phase7` | 0 | `8/8` |
| Isolated Local DB Backup & Restore Drill | `backup-postgres.sh` + `restore-drill.sh` on `cafe_pos_restore_drill` | 0 | `1` tenant, `9` orders, `87` `FORCE RLS` tables preserved |
| Security Dependency Scan (`npm audit --omit=dev`) | `backend` + `frontend` | 0 | `0` vulnerabilities |

## Unexecuted / Environment-Limited Checks
- `docker compose -f compose.production.yml config --quiet`: `docker` CLI not installed in this macOS sandbox.
- `k6` high-concurrency load/stress suite: `k6` not installed in this macOS sandbox (local Node HTTP health check: `p50: 0.16 ms`, `p95: 0.59 ms`, `p99: 7.22 ms`).
