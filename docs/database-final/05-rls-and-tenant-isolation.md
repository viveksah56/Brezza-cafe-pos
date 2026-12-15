# 05 — Row-Level Security & Tenant Isolation

- **Canonical Registry:** `docs/database-final/rls-coverage.json`
- **Live PostgreSQL Verification:**
  - **`89 / 89`** tenant-owned tables have BOTH `ENABLE ROW LEVEL SECURITY` AND `FORCE ROW LEVEL SECURITY`, backed by `89` active policies.
  - Only `10` platform/system tables (`_prisma_migrations`, `feature_definitions`, `plan_features`, `plan_versions`, `plans`, `platform_plans`, `platform_settings`, `rate_limit_buckets`, `support_cases`, `tenants`) are intentionally non-RLS.
  - Restricted runtime role `chiyapos_runtime`: `rolsuper = false`, `rolbypassrls = false`, `rolcreaterole = false`, `rolcreatedb = false`.
- **Automated Cross-Tenant & Pool-Reuse Tests:** `phase1-foundation.test.ts` (**4/4 PASS**) and `phase7-production-readiness.test.ts` (`SEC-008` — **PASS**) verify fail-closed missing tenant context, composite FK cross-tenant blocking, and transaction-local isolation across pooled connections.
