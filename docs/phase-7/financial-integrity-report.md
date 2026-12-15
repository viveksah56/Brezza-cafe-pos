# ChiyaPOS Phase 7 — Financial Integrity Report (`QA-003`)

- **Integer-Paisa Precision:** All monetary values in the backend pricing engine and database schemas use integer paisa (`BigInt` / `BIGINT`), avoiding IEEE-754 floating-point drift.
- **Authoritative Server Pricing:** `ALLOW_UNSAFE_LOCAL_PRICING` is `false` (and explicitly forbidden from being `true` when `NODE_ENV=production` in `backend/src/config/env.ts`).
- **Unverified Digital Settlement Gate:** `ALLOW_UNVERIFIED_DIGITAL_SETTLEMENT` is `false` (and explicitly forbidden in production by `envSchema.superRefine`).
- **Immutable Snapshots & Audit:** Order line items capture immutable price/name snapshots at order creation; void and refund operations require Manager PIN + reason and emit audit logs.
- **Verification:** Covered by `test:phase2` (pricing engine unit + integration tests), `test:phase3` (payment engine + shift gates), and `test:phase7` (`OPS-008`).
