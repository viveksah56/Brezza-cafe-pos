# 10 — Database Persistence Verification

- **Canonical Evidence:** `docs/frontend-functional/database-persistence-results.md`.
- **Schema & Isolation:** `98` Prisma models across `26` schema files with PostgreSQL `FORCE ROW LEVEL SECURITY` (`chiyapos_runtime`) active.
- **Verified Persistence Across Reload / Independent Queries:** Café Setup profile, Menu 86'd availability, POS Order + Cash settlement, Expenses approval/payment → `/finance` P&L, and live `POST /api/v1/customers` (`HTTP 201`).
- **Financial Integrity:** `40/40` backend unit tests confirm integer-paisa `BigInt` precision, VAT extraction, split-bill allocation, refund reservation math, and daily reconciliation without physical deletion of immutable financial records.
