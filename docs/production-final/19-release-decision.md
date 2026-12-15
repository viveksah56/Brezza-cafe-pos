# 19 — All 15 Independent Release Decisions

Canonical JSON: `docs/production-final/release-decisions.json`

| # | Scope | Decision | Primary Evidence / Remaining Blocker |
|---:|---|---|---|
| 1 | **Local development** | **GO** | `0` ESLint/TS errors, `82/82` backend tests, `9/9` integrated E2E, `138/138` contrast, `0` DB orphans |
| 2 | **Local production-equivalent deployment** | **CONDITIONAL_GO** | Native `frontend/dist` (`225.93 KiB` gzip) + `backend/dist` + PG 18.6 PASS; `docker` CLI unavailable locally |
| 3 | **Synthetic café pilot** | **GO** | Multi-tenant/multi-outlet synthetic workflows, reconciliation, offline cash resilience PASS |
| 4 | **Hosted staging** | **NOT_VERIFIED** | `EXT-01`–`EXT-03`: Provisioned staging server, managed PostgreSQL, TLS, remote deploy |
| 5 | **Controlled live café pilot** | **CONDITIONAL_GO** | Cash-first web POS only after staging verify, off-host backup/PITR drill, merchant consent, on-site printer test (`EXT-08`), legal clearance |
| 6 | **Commercial web cash POS** | **CONDITIONAL_GO** | Requires hosted production infra, WAL PITR, 15m/60m `k6` load tests (`EXT-07`), IRD/VAT legal clearance, Stage 1 pilot sign-off |
| 7 | **Offline cash operations** | **CONDITIONAL_GO** | Local Dexie/outbox + `SYNC-001..011` PASS; requires staging & Stage 1 pilot verification |
| 8 | **Manual payment methods (Static QR / Bank / External Card)** | **CONDITIONAL_GO** | Merchant-evidence policy & non-PCI guardrails PASS; requires merchant SOP sign-off |
| 9 | **Fonepay** | **NO_GO** | `EXT-04`: Official merchant UAT contract, live credentials, sandbox verification |
| 10 | **eSewa** | **NO_GO** | `EXT-05`: Reachable sandbox host, live merchant product code & signing secret |
| 11 | **Khalti** | **NO_GO** | `EXT-05`: Reachable sandbox host, live merchant API secret key |
| 12 | **NEPALPAY QR** | **NO_GO** | `EXT-04`: Official NCHL / acquiring bank technical spec & certification |
| 13 | **Refund operations** | **CONDITIONAL_GO** | Cash & internal refund reservation engine PASS; provider API refunds blocked with gateways |
| 14 | **Paid SaaS checkout** | **NO_GO** | `EXT-06`: Platform merchant account approval & qualified commercial gateway |
| 15 | **Full commercial launch** | **NO_GO** | All external blockers (`EXT-01`–`EXT-10`), Nepal legal/IRD clearance, physical hardware & Stage 1/2 pilot acceptance |
