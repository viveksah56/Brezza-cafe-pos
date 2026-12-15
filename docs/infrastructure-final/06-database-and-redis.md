# 06 — PostgreSQL & Redis Infrastructure

- **PostgreSQL (`BREZZA-DATABASE-FINAL-001`):** `PostgreSQL 18.6` + `Prisma 7.10.1`, `89/89` `FORCE ROW LEVEL SECURITY` tables, restricted `chiyapos_runtime` (`rolsuper=false`, `rolbypassrls=false`), separate `MIGRATION_DATABASE_URL` in `compose.production.yml`, explicit connection-pool limits & statement timeouts in `backend/src/lib/dbConnect.ts`.
- **Redis & Durable Financial State:** PostgreSQL remains the sole authoritative store for orders, payments, reservations, idempotency, and recovery; volatile Redis state is never relied upon as the sole durable payment-recovery mechanism.
- **Hosted Managed Services:** TLS (`sslmode=verify-full`), private VPC peering, and managed Redis authentication remain pending hosted staging/production provisioning.
