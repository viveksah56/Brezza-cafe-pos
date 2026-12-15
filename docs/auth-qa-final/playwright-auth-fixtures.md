# Playwright Static Preview & Auth Fixture Architecture

- **Static Production Preview:** Configured `frontend/vite.config.ts` `preview` (`127.0.0.1:4173`) with `/api` and `/health` proxy to Express backend (`127.0.0.1:8000`).
- **Git & Artifact Safety:** Added `frontend/playwright/.auth/` to root `.gitignore` so temporary `storageState` files can never be committed or published.
- **Cross-Browser Spec:** Added `frontend/tests/e2e/auth-cross-browser.spec.ts` running against static `vite preview` across Chromium, Firefox, and WebKit.
