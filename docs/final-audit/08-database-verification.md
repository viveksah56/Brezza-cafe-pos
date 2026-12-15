# Database, Migrations & Query Plans (`08-database-verification.md`)

- **Schema:** `96` Prisma models, `69` enums (`backend/prisma/schema/`), `6` migrations applied (`npx prisma migrate status` -> `Database schema is up to date!`).
- **Live PostgreSQL RLS Verification:**
  - Total tables in `public`: `96`
  - Tables with `ENABLE ROW LEVEL SECURITY`: `87`
  - Tables with `FORCE ROW LEVEL SECURITY`: `87` (`100%` of RLS-enabled tables)
  - Global/platform tables without RLS (`9`): `feature_definitions`, `plan_features`, `plan_versions`, `plans`, `platform_plans`, `platform_settings`, `rate_limit_buckets`, `support_cases`, `tenants`.
  - Runtime role `chiyapos_runtime`: `rolsuper = false`, `rolbypassrls = false`.
- **Representative `EXPLAIN (ANALYZE, BUFFERS)` Plans:**
  - `cafe_orders` (`ORDER BY created_at DESC LIMIT 20`): `Execution Time: 0.037 ms`, `Planning Time: 0.892 ms`, `Buffers: shared hit=5`.
  - `audit_logs` (`ORDER BY created_at DESC LIMIT 20`): `Execution Time: 0.111 ms`, `Planning Time: 1.290 ms`, `Buffers: shared hit=8 dirtied=1`.
