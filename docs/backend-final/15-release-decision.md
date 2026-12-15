# 15 — Independent Backend Release Decisions

| Gate | Decision | Justification |
|---|---|---|
| **Local Backend** | **GO** | `82/82` tests PASS across `26` unit/document/printing/RLS/concurrency/integration files; `0` unsafe raw SQL; `0` direct controller Prisma writes; all lab p95 latency budgets met |
| **Production Build** | **GO** | `npm run typecheck` (`0` errors), `npm run build` (`0` errors), `npm audit --omit=dev` (`0` vulnerabilities) |
| **Hosted Staging** | **NOT_VERIFIED** | Requires provisioned staging server, managed PostgreSQL, and remote deployment |
| **Production Backend** | **CONDITIONAL_GO** | Contingent on hosted staging smoke tests, 15-min/60-min sustained k6 load/endurance tests, off-host encrypted backup & PITR restore drill, and live Sentry alerting |
| **Payment Operations** | **NO_GO** | Cash & manual recorded flows are qualified internally; live Fonepay, eSewa, Khalti, NEPALPAY QR, and paid SaaS checkout remain disabled pending official merchant UAT contracts, reachable sandbox hosts, and live credentials |
