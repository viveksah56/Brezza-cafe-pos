# 07 — Transactions & Concurrency

Verified against live PostgreSQL (`cafe_pos_phase1_test` under `chiyapos_runtime`):
- **Atomic Numbering & Order State:** `phase2-foundation.test.ts` (**PASS**) — concurrent atomic sequence generation, idempotency, shift gates.
- **Inventory & GRN Concurrency:** `inventory-concurrency.test.ts` (**2/2 PASS**) — prevents duplicate opening stock and GRN over-receiving under concurrent submissions while reconciling ledger.
- **Subscription Quota & Recipe Consumption:** `phase5-saas-inventory.test.ts` (**3/3 PASS**) — concurrent quota enforcement and exactly-once order recipe consumption.
- **Sync, Loyalty & Udharo Atomicity:** `phase6-sync-crm-loyalty.test.ts` (**3/3 PASS**) — push idempotency, conflict detection, loyalty duplicate protection, Udharo credit-limit enforcement.
- **Deadlocks Observed:** `0` (`pg_stat_database.deadlocks = 0`).
