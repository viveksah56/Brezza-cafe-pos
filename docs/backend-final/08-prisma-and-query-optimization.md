# 08 — Prisma & Query Optimization

- **Schema & Migrations:** `98` Prisma models across `26` schema files and `8` migrations (`@prisma/adapter-pg` `^7.10.1`).
- **Pagination & Bounded Queries:** `list-optimization.test.ts` (**2/2 PASS**) verifies server-side pagination, max `pageSize` caps, strict sort allowlists, and tenant-isolated search across customer and platform endpoints.
- **Query Hygiene:** `0` `$queryRawUnsafe` / `$executeRawUnsafe` usages; transaction-scoped Prisma clients preserve PostgreSQL RLS tenant context across connection pool reuse.
- **Observed Query Latency (Local Lab):** Paginated reads `p95 = 8.01–14.12ms`, dashboard aggregations `p95 = 24.38–24.96ms`.
