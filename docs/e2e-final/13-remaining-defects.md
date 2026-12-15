# 13 — Remaining Defects & External Blockers

## Internal Defects
- **Open P0 / P1 / P2 Internal Defects:** **0**

## External Blockers
1. **Hosted Staging & Production Infrastructure (`EXT-01`–`EXT-03`):** Provisioned cloud server, managed PostgreSQL with WAL PITR, TLS, and Nginx.
2. **Live Payment Gateway UAT & Credentials (`EXT-04`–`EXT-06`):** Fonepay, eSewa, Khalti, and NEPALPAY QR remain disabled for live transactions until official merchant contracts and credentials are authorized.
3. **Paid SaaS Subscription Checkout:** Remains disabled pending platform merchant approval.
4. **Physical POS Hardware (`EXT-08`):** 58mm/80mm thermal printers and cash drawer triggers require on-site hardware qualification.
5. **Sustained Hosted Load & Cross-Browser CI (`EXT-07`):** 15-min/60-min `k6` workloads on staging + Firefox/WebKit Playwright suites against `vite preview` using `storageState` fixtures.
