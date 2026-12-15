# BREZZA-RELEASE-001 — Commercial Release Qualification & Go/No-Go Decision

- **Date:** 2026-12-14 (Asia/Kathmandu)
- **Workspace:** `/Users/bibeksah/Documents/bibek-project/brezza-cafe-pos` (non-Git workspace; no Docker CLI or hosted production server provisioned locally)
- **Consolidated Prior Evidence:**
  - `docs/final-qualification/00-executive-summary.md`
  - `docs/production-readiness/30-final-production-report.md`
  - `docs/payment-integration/final-qualification/executive-summary.md`
  - `docs/pilot/pilot-exit-report.md`
  - `docs/pilot/remediation/root-cause-analysis.md`

---

## 1. Honest Release Checklist (15 Commercial Gates)

- [ ] Production infrastructure provisioned *(Blocked: cloud server, Docker runtime, and managed PostgreSQL 18 PITR not yet provisioned)*
- [ ] Domain and HTTPS verified *(Blocked: production domain DNS and TLS certificates not yet provisioned)*
- [ ] Environment secrets configured *(Local templates & startup Zod validation verified; hosted production secret store not yet provisioned)*
- [x] Database migrations executed safely *(All 8 Prisma migrations including `20261214000000_phase17_performance_indexes` applied & verified locally on PostgreSQL 18; target prod DB pending)*
- [x] Backup restoration tested *(Local AES-256-CBC `29.28 MB` backup + isolated restore drill passed in `3s` with `100%` parity across `89` `FORCE RLS` tables; target-host restore drill pending)*
- [ ] CI/CD deployment verified *(Workflows `.github/workflows/security.yml` & `deploy-production.yml` authored; live runner execution & staging→prod digest promotion pending Git remote + deploy secrets)*
- [x] Security and tenant isolation passed *(`0` FE/BE prod CVEs, `NO_SECRETS_FOUND`, non-superuser `chiyapos_runtime`, `89` `FORCE RLS` tables, `test:phase1` & `test:phase7` `100% PASS`)*
- [ ] Monitoring and alerting operational *(Health/live/ready/draining endpoints & structured logs verified locally; hosted Sentry/alert routing pending production DSN & ops channels)*
- [ ] Cashier and hardware tests passed *(Web Cashier POS E2E & ESC/POS unit generation verified; physical 58mm/80mm thermal printer, cash drawer & POS tablet hardware tests pending)*
- [x] Payment methods qualified by scope *(Cash, Offline Cash, Static QR, Bank Transfer, External Card, and Internal Refunds qualified locally; Fonepay, eSewa, Khalti, and NEPALPAY QR explicitly gated `NO_GO` / disabled until credentials & contracts are verified)*
- [x] SaaS billing qualified or explicitly disabled *(Paid SaaS checkout explicitly disabled in production / gated `NO_GO` until Brezza platform merchant account and commercial pricing are approved)*
- [ ] Pilot and merchant acceptance obtained *(Synthetic dry run `GO`; Stage 1 7–14 day live 1-café pilot `0` days completed — `NOT_VERIFIED`)*
- [ ] Legal and fiscal obligations verified *(Blocked: Nepal IRD/VAT billing compliance, Terms/Privacy legal review, and NRB payment compliance pending)*
- [ ] Rollback and support procedures tested *(Runbooks & `scripts/rollback/rollback-release.sh` authored; live target-environment rollback drill pending staging host)*
- [ ] Authorized release approval obtained *(Blocked: requires executive & merchant release owner sign-off after external gates pass)*

---

## 2. Independent Commercial Release Decisions (§17)

| Commercial Scope | Local / Code | Production Launch | Decision Basis |
|---|---|---|---|
| **Cash-Only Web POS** | **GO** | **NO_GO** | Code & tests `GO`; blocked on hosted infra/TLS, physical printer test, Stage 1 pilot, and legal/IRD sign-off. |
| **Offline Cash POS** | **GO** | **NO_GO** | Local Dexie/IndexedDB sync `GO`; requires Stage 1 pilot field validation. |
| **Internal Refunds & Reconciliation** | **GO** | **NO_GO** | Local engine `GO`; requires hosted production & pilot reconciliation. |
| **Fonepay / eSewa / Khalti / NEPALPAY QR** | **NOT_VERIFIED** (mock PASS) | **NO_GO** | External merchant credentials, official acquiring specs (Fonepay/NCHL), and hosted HTTPS callback verification required. |
| **Paid SaaS Subscriptions** | **NO_GO** | **NO_GO** | Requires live Brezza platform merchant account, approved commercial pricing, and legal sign-off. |
| **Full Commercial Launch** | **NO_GO** | **NO_GO** | Blocked until all 10 unticked external/operational gates above are completed and verified. |
