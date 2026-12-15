# 13 — Remaining Defects & External Blockers

## Internal Defects
- **Open P0 / P1 / P2 Internal Defects:** **0** (all visual, contrast, sheet-width, keyboard-a11y, and `/pos/terminal` CLS defects fixed and verified).

## External Blockers & CI Follow-Ups
1. **Hosted Staging & Production Infrastructure (`EXT-01`–`EXT-03`):** Domain, TLS, Nginx/CDN cache headers, and hosted smoke tests require provisioned staging/production servers.
2. **Live Digital Payment Gateways (`EXT-04`–`EXT-06`):** Fonepay, eSewa, Khalti, and NEPALPAY QR remain disabled for live transactions until official merchant UAT contracts, reachable sandbox hosts, and live credentials are authorized.
3. **Paid SaaS Subscription Checkout:** Remains disabled pending platform merchant approval.
4. **Physical Thermal Printers & Cash Drawers (`EXT-08`):** 58mm/80mm physical hardware qualification requires on-site devices.
5. **Cross-Browser CI & Auth Fixtures:** Run Firefox/WebKit Playwright suites against `vite preview` using Playwright `storageState` auth fixtures to avoid hitting the backend IP login rate limiter.
6. **Manual Screen-Reader Audit:** Automated Axe (`0` violations) should be complemented with manual VoiceOver/NVDA testing prior to claiming full WCAG conformance.
