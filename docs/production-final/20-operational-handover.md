# 20 — Operational Handover & Business Owner Next Actions

## Exact Next Actions Required from the Business Owner
1. **Authorize Private Git Repository (`EXT-10`):** Approve `git init` and private GitHub push (`.gitignore` hardened; `0` secrets across `1,664` scanned files), then pin GitHub Actions to full commit SHAs.
2. **Provision Staging & Production Hosting (`EXT-01`–`EXT-03`):** Authorize cloud compute (with Docker), managed PostgreSQL 18 (with TLS + continuous WAL archiving for PITR), domain DNS + HTTPS certificates, and encrypted off-host backup storage.
3. **Execute Staging Smoke, Load & Rollback Drills (`EXT-07`, `EXT-09`):** Run Docker container builds/Trivy scans, cross-browser Playwright against `vite preview`, 15-min/60-min `k6` load/endurance tests, WAL PITR drill, rollback drill, and Sentry test alert.
4. **Obtain Nepal Legal & Tax Clearance:** Engage qualified Nepal legal/tax counsel for PAN/VAT, IRD electronic billing / CBMS applicability, privacy/data retention, merchant agreements, and NRB payment-software boundaries.
5. **Authorize Stage 1 Cash-First Café Pilot (`EXT-08`):** Select 1 pilot café, qualify physical 58mm/80mm thermal printers and cash drawer on-site, train staff in English/Nepali, and run 7–14 operating days with daily cash/inventory reconciliation.
6. **Complete Merchant Gateway UAT (`EXT-04`–`EXT-06`):** Obtain official Fonepay & NEPALPAY UAT contracts and reachable eSewa/Khalti merchant credentials before enabling any live digital payment gateway or paid SaaS checkout.
