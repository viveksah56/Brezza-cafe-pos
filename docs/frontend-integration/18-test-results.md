# Test Results (`FE-INTEGRATION-FINAL-001`)

| Suite | Command | Exit Code | Result |
|---|---|---|---|
| Deep Sub-Dialogs & Negative Paths | `cd frontend && npx playwright test --project=chromium tests/e2e/deep-dialogs-and-negative.spec.ts` | 0 | PASS (`3/3`, `12.2s`) |
| Core Functional & Persistence E2E | `cd frontend && npx playwright test --project=chromium tests/e2e/fe-integration.spec.ts` | 0 | PASS (`4/4`, `13.9s`) |
| All 9 Role Login Scenarios (`ROL-01`–`ROL-09`) | `cd frontend && npx playwright test --project=chromium tests/responsive/role-logins.spec.ts` | 0 | PASS (`9/9`, `29.5s`) |
| Cross-Browser Responsive & A11y (`all-routes.spec.ts`) | `cd frontend && npx playwright test tests/responsive/all-routes.spec.ts` | 0 | PASS (`233/233`, `0` overflows, `0` axe) |
| Frontend Lint & Production Build | `cd frontend && npm run lint && npm run build` | 0 | PASS (`0` errors, `0` warnings, `298ms`) |
| Backend Typecheck & Build | `cd backend && npm run typecheck && npm run build` | 0 | PASS (Prisma 7.10.1 + `tsc`) |
| Backend Unit (`pagination`, `search`) | `cd backend && npx tsx --test tests/unit/pagination.test.ts tests/unit/search.test.ts` | 0 | PASS (`6/6`) |
| Backend Phase 1 (`phase1-foundation`) | `cd backend && npm run test:phase1` | 0 | PASS (`4/4`) |
| Backend Phase 2 (`phase2-orders`) | `cd backend && npm run test:phase2` | 0 | PASS (`6/6`) |
| Backend Phase 3 (`phase3-payments`) | `cd backend && npm run test:phase3` | 0 | PASS (`3/3`) |
| Backend Phase 5 (`phase5-inventory`) | `cd backend && npm run test:phase5` | 0 | PASS (`3/3`) |
| Backend Phase 6 (`phase6-crm-offline`) | `cd backend && npm run test:phase6` | 0 | PASS (`3/3`) |
| Backend Phase 7 (`phase7-production-readiness`) | `cd backend && npm run test:phase7` | 0 | PASS (`8/8`) |
