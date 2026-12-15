# Financial & Isolation Reconciliation (`BREZZA-SEED-001`)

## Financial Reconciliation (`verifyDatabaseSeed(100)`)
- **Seeded Paid Orders:** `17,993`
- **Paid Order Total (Paisa):** `2,653,562,304` (`NPR 26,535,623.04`)
- **Settled Payments Total (Paisa):** `2,653,562,304` (`NPR 26,535,623.04`)
- **Reconciled:** `true` (0 paisa discrepancy)

## Test & Verification Results
- `cd backend && npm run typecheck` — **PASS** (`0` errors)
- `cd backend && npm run db:seed:full` (including repeat idempotency run) — **PASS** (`50.53s`)
- `cd backend && npm run db:seed:verify` — **PASS** (`99` tables audited, `0` below target, `reconciled: true`)
- `cd backend && npx tsx --test tests/seed/seeder.test.ts` — **PASS** (`4/4` tests passed: production rejection, >=100 table counts & financial reconciliation, `brezza-demo-cafe` high-volume + 8 `.example.test` accounts, Starter 1-outlet limit & cross-tenant isolation)
