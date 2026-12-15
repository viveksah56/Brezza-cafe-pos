# 01 — Schema & Model Audit

- **Canonical Registry:** `docs/database-final/model-coverage.json` (`98` Prisma models across `26` `.prisma` files under `backend/prisma/schema/`).
- **Financial Data Types:** All monetary amounts use `BigInt` (integer paisa) and basis-point integers — zero floating-point currency storage.
- **Tenant & Outlet Ownership:** All `89` tenant-owned domain tables enforce tenant ownership with composite tenant-scoped foreign keys and `FORCE ROW LEVEL SECURITY`.
- **Duplicate Models:** `0` duplicate models identified.
