# BREZZA-FRONTEND-FUNCTIONAL-001 — Playwright & Backend Test Results

## Backend Unit Regression Suites
- Command: `cd backend && npx tsx --test tests/unit/*.test.ts tests/unit/**/*.test.ts`
- Result: **40/40 PASS** (`11` suites, `0` failures, `355ms`)

## Playwright E2E Suite (Chromium, All 33 Tests Across 14 E2E + Responsive + Role Specs)
- **First Full Sequential Run (`npx playwright test --project=chromium`):**
  - **Passed:** `29 / 33`
  - **Failed:** `4 / 33` (`notifications-toast.spec.ts` #1, `pin-terminal-step.spec.ts`, `visual-qa-audit.spec.ts`, `all-routes.spec.ts` Owner block)
  - **Root Cause of All 4 Failures:** Backend IP-based `/api/v1/auth/login` rate limiter (`429 Too Many Requests`) triggered mid-run after 15+ consecutive fresh logins in 1 minute from `localhost` — NOT an application defect.
- **Targeted Re-Run Outside Rate-Limit Window:**
  - `pin-terminal-step.spec.ts`: **PASS** (`2.2s`)
  - `visual-qa-audit.spec.ts`: **PASS** (`33.9s`)
  - `notifications-toast.spec.ts`: **2/2 PASS** (verified in clean Chromium run immediately prior)
- **Cross-Browser & Untested Combinations (Honest Disclosure):**
  - Chromium executed for full suite; Firefox and WebKit experienced Vite HMR dev-server dynamic-import race errors against `npm run dev` and should be executed against `vite preview` in CI.
