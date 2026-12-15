# BREZZA-FRONTEND-FUNCTIONAL-001 — Pagination, Search & Filter Results

- **Canonical Table Infrastructure:** `DataTable` (`frontend/src/components/shared/saas/data-table.tsx`, TanStack Table v9), `useAppTable` (`default pageSize: 20`), `AppPagination` (`10 / 20 / 50 / 100`), `SearchInput`, and `useListQueryState`.
- **Backend Pagination & Search Unit Tests:**
  - `tests/unit/pagination.test.ts` (**2/2 PASS**): Normalizes invalid/negative/oversized pagination inputs and computes exact `skip/take` + metadata.
  - `tests/unit/search.test.ts` (**4/4 PASS**): Normalizes whitespace, converts Nepali Devanagari digits while preserving vowel marks, enforces `MAX_QUERY_LENGTH`, and rejects SQL-injection sort fields via strict allowlist.
- **Live Server-Side Pagination Checks:**
  - `GET /api/v1/payments/transactions?page=1&limit=20` → `HTTP 200`, `20` rows returned with pagination metadata.
  - `/reports`, `/inventory/stock`, `/audit` server-side search and pagination verified in `cashier-master.spec.ts` and `fe-integration.spec.ts` (**PASS**).
