# 15 — Independent Database Release Decisions

| Gate | Decision | Justification |
|---|---|---|
| **Local Database** | **GO** | PostgreSQL 18.6 + Prisma 7.10.1 verified: `98` models, `8` migrations, `307` indexes, `89/89` FORCE RLS tables, restricted `chiyapos_runtime`, `99.83%` cache hit, `0` deadlocks, `82/82` backend/DB tests PASS |
| **Staging Database** | **NOT_VERIFIED** | No hosted staging PostgreSQL instance provisioned or verified yet |
| **Production Database** | **CONDITIONAL_GO** | Contingent on managed PostgreSQL provisioning, TLS, WAL archiving, staging migration verification, and expand-contract `CASCADE → RESTRICT` hardening on financial FKs |
| **Financial Integrity** | **GO** | Integer-paisa `BigInt` precision, atomic numbering, inventory/GRN/Udharo/refund concurrency, and tenant isolation verified against live PostgreSQL |
| **Disaster Recovery** | **CONDITIONAL_GO** | Encrypt-then-MAC (`0600` perms) backup, wrong-key rejection, 1-byte tampering rejection, and 1s isolated restore (`89` FORCE RLS tables preserved) PASSED locally; off-host storage + WAL PITR drill remain externally blocked pending hosted infrastructure |
