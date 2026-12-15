# Test Results (`34-test-results.md`)

| Suite | Command | Exit Code | Result |
|---|---|---|---|
| Expenses & Finance E2E (`OWNER-018` & `OWNER-019`) | `cd frontend && npx playwright test --project=chromium tests/e2e/expenses-and-finance.spec.ts` | 0 | **PASS (`1/1`, `6.0s`, `0` axe violations)** |
| Owner & Core Playwright Suites (`fe-integration`, `deep-dialogs-and-negative`, `role-logins`, `auth-recovery-and-signup`, `pin-terminal-step`, `notifications-toast`) | `cd frontend && npx playwright test --project=chromium ...` | 0 | **PASS (`20/20`, `1.1m`)** |
| Frontend Lint & Production Build | `cd frontend && npm run lint && npm run build` | 0 | **PASS (`0` errors, `0` warnings, `351ms`)** |
| Backend Typecheck & Build | `cd backend && npm run typecheck && npm run build` | 0 | **PASS** (Prisma 7.10.1 + `tsc`) |
| Backend Unit (`pagination`, `search`) & Phase 1–3, 5–7 | `unit (6/6)`, `phase1 (4/4)`, `phase2 (6/6)`, `phase3 (3/3)`, `phase5 (3/3)`, `phase6 (3/3)`, `phase7 (8/8)` | 0 | **PASS (`33/33`)** |
