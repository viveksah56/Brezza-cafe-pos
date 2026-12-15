# Negative-Path Tests (`28-negative-path-tests.md`)

- **Command:** `cd frontend && npx playwright test --project=chromium tests/e2e/deep-dialogs-and-negative.spec.ts` (Test 3) & `cd backend && npm run test:phase7`
- **Verified Negative Paths:**
  1. Unauthenticated `GET http://localhost:8000/api/v1/pos/orders` -> `401 AUTH_REQUIRED`.
  2. Authenticated `cashier@gmail.com` calling `GET http://localhost:8000/api/v1/admin/overview` -> `403` (`[401, 403]` enforced server-side).
  3. Owner `/setup` submitting invalid 1-char café name `"A"` -> displays validation error (`café name must be at least 2 characters`) and preserves input value `"A"`.
  4. Backend Phase 7 (`SEC-006`, `SEC-007`, `SEC-008`, `OPS-007`, `OPS-008`) -> `8/8` pass (`403 CORS_FORBIDDEN`, `401 AUTH_REQUIRED`, `503` draining readiness, non-superuser `FORCE ROW LEVEL SECURITY`).
- **Status:** `COMPLETE_VERIFIED`.
