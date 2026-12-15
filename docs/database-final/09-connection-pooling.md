# 09 — Connection Pooling

Audited `backend/src/lib/dbConnect.ts`:
- Uses `@prisma/adapter-pg` (`PrismaPg`) with explicit environment-driven pool controls:
  - `max: env.DATABASE_POOL_MAX`
  - `connectionTimeoutMillis: env.DATABASE_CONNECT_TIMEOUT_MS`
  - `idleTimeoutMillis: env.DATABASE_IDLE_TIMEOUT_MS`
  - `statement_timeout: env.DATABASE_STATEMENT_TIMEOUT_MS`
- Bounded `checkDbReadiness(2000ms)` powers `/health/ready`, and `disconnectDb()` ensures clean shutdown.
- Transaction-local RLS context (`SET LOCAL`) is verified safe under connection pool reuse (`phase1-foundation.test.ts` — **PASS**).
