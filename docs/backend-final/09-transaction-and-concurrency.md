# 09 — Transaction Integrity & Concurrency

Verified directly against PostgreSQL (`cafe_pos_phase1_test` under `chiyapos_runtime`):
- **Atomic Order Numbering & Idempotency:** `phase2-foundation.test.ts` (`P2-T22`–`P2-T30` — **PASS**) verifies concurrent atomic invoice/order numbering, idempotency, state transitions, shift gates, and payment blocking.
- **Inventory & GRN Concurrency:** `inventory-concurrency.test.ts` (**2/2 PASS**) prevents duplicate opening stock under concurrent requests and prevents over-receiving under concurrent GRN submissions while reconciling the stock ledger.
- **Subscription Quota Concurrency:** `phase5-saas-inventory.test.ts` (`T06-T21` — **PASS**) enforces concurrent quota checks and exactly-once order recipe consumption.
- **Offline Sync & Udharo Atomicity:** `phase6-sync-crm-loyalty.test.ts` (**3/3 PASS**) verifies sync push idempotency, digest/price conflict resolution, loyalty duplicate protection, and Udharo credit-limit + FIFO repayment.
- **External Calls Outside Transactions:** Payment gateway network calls execute outside DB transactions; transactional reservations prevent double-collection and over-refunding.
