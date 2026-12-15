# OPT-019 — Security & Financial Regression

- **PostgreSQL `FORCE ROW LEVEL SECURITY`:** Verified across Phases 1–6 via `chiyapos_runtime` direct SQL and cross-tenant negative tests.
- **Financial & Sync Integrity:** Verified atomic order numbering, integer-paisa `BigInt` pricing, Phase 3 payment verification gate, Phase 5 inventory consumption, and Phase 6 `SyncReceipt` digest idempotency + Udharo credit limit + loyalty atomic debit.
