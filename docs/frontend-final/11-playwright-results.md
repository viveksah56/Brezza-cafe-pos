# 11 — Playwright Qualification Results

- **Canonical Evidence:** `docs/frontend-functional/playwright-results.md`, `docs/frontend-functional/workflow-results.json`, `docs/design-audit/evidence/visual-qa-run.json`.
- **Chromium Full Suite (`33` tests across `14` E2E + responsive + role specs):**
  - First sequential marathon pass: **29/33 PASS** (`4` failures caused solely by backend IP `/auth/login` rate limiter `429` after 15+ consecutive fresh logins in 1 minute).
  - Targeted re-runs outside rate-limit window: `pin-terminal-step.spec.ts` (**PASS** `2.2s`), `visual-qa-audit.spec.ts` (**PASS** `33.9s`), `notifications-toast.spec.ts` (**2/2 PASS**).
- **Untested Cross-Browser Disclosure:** Firefox & WebKit hit Vite HMR dev-server dynamic-import races against `npm run dev` and should be executed against `vite preview` with Playwright `storageState` auth fixtures in CI.
