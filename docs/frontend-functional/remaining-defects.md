# BREZZA-FRONTEND-FUNCTIONAL-001 — Remaining Defects & External Blockers

## Internal Functional Defects
- **Open P0 / P1 / P2 Internal Code Defects:** **0**
- **Test-Harness Operational Note:** Running all 33 Playwright tests back-to-back with fresh `POST /api/v1/auth/login` calls per test triggers the backend's intentional brute-force login rate limiter (`429`). Using Playwright `storageState` auth fixtures in CI (reusing authenticated sessions per role) avoids triggering the production login rate limiter during marathon test runs without weakening backend security.

## External Blockers (Unchanged & Explicitly Preserved)
1. **Live Digital Payment Gateways (`Fonepay`, `eSewa`, `Khalti`, `NEPALPAY QR`):** Remain disabled for production/live transactions pending official merchant UAT contracts, reachable sandbox hosts, and live merchant credentials (`EXT-04`–`EXT-06`).
2. **Paid SaaS Subscription Checkout:** Remains disabled pending platform merchant approval.
3. **Physical POS Hardware:** 58mm/80mm thermal printers and cash drawer triggers require on-site hardware qualification (`EXT-08`).
4. **Cross-Browser CI (`Firefox` / `WebKit`):** Should run against a static `vite preview` server in CI rather than Vite HMR `npm run dev`.
5. **Flutter Mobile SDK Verification:** `flutter analyze` / `flutter test` for `mobile/` require a host/CI runner with Flutter `>=3.24.0` installed.
