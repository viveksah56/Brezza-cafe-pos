# 14 — Independent Infrastructure Release Decisions

| Gate | Decision | Justification |
|---|---|---|
| **Local Production-Equivalent Deployment** | **CONDITIONAL_GO** | Native local production builds (`frontend/dist` + `backend/dist` + PostgreSQL 18.6) pass all unit/integration/E2E tests; Docker container build & runtime smoke tests are `NOT_VERIFIED` locally because `docker` CLI is not installed |
| **Hosted Staging** | **NOT_VERIFIED** | No hosted staging environment provisioned or deployed yet |
| **Production Infrastructure** | **NOT_VERIFIED** | No hosted production compute, DNS/TLS, managed PostgreSQL, or live alerting verified yet |
| **Disaster Recovery** | **CONDITIONAL_GO** | Local Encrypt-then-MAC (`0600`) backup, wrong-key rejection, 1-byte tampering rejection, and `1s` isolated restore (`89/89` FORCE RLS) PASSED; off-host storage & continuous WAL PITR drill remain externally blocked |
| **Controlled Live Pilot** | **CONDITIONAL_GO** | Eligible for cash-first web POS pilot ONLY after hosted staging verification, Docker smoke tests, off-host backup/PITR drill, merchant consent, and on-site 58mm/80mm printer test |
| **Commercial Operation** | **NO_GO** | Blocked pending hosted production infra, 15-min/60-min `k6` load/endurance tests, live payment gateway UAT & credentials, paid SaaS checkout approval, and legal/tax sign-off |
