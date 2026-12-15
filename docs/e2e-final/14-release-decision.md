# 14 — Independent Integrated Release Decisions

| Gate | Decision | Justification |
|---|---|---|
| **Local Integration** | **GO** | `82/82` backend unit/RLS/concurrency/integration tests PASS; `9/9` integrated Chromium E2E workflows PASS; `0` DB orphans & `0` negative financial totals across `20,118` orders & `18,015` payments |
| **Synthetic Pilot** | **GO** | Multi-tenant / multi-outlet synthetic workflows, cash settlement, KOT/KDS, inventory/GRN, Udharo/loyalty, offline resilience, and daily reconciliation verified end-to-end |
| **Hosted Staging** | **NOT_VERIFIED** | No hosted staging infrastructure or remote deployment verified yet |
| **Controlled Live Pilot** | **CONDITIONAL_GO** | Eligible for cash-first web POS pilot ONLY after hosted staging verification, off-host encrypted backup + WAL PITR drill, merchant consent, and physical 58mm/80mm printer test; unqualified digital gateways remain disabled |
| **Commercial Operation** | **NO_GO** | Blocked pending official merchant UAT & live credentials for Fonepay/eSewa/Khalti/NEPALPAY, paid SaaS checkout approval, 15-min/60-min hosted load/endurance tests, and legal/tax sign-off |
