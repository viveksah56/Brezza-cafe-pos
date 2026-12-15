# REF-003 — Remaining Tasks

1. Adopt `SearchInput`, `useSearch`, and `AbortSignal` across remaining feature pages (`customers-udharo-page`, `inventory-panels`, `menu-management-page`, `hq-command-page`, `staff-roles-page`) as needed.
2. Add Vitest fake-timer unit tests for `useDebounce`, `useDebouncedCallback`, `useThrottle`, and `useSearch`, plus Playwright search/cancellation/a11y E2E tests in CI.
3. Add `pg_trgm` GIN indexes via Prisma migration if tenant catalogs grow beyond 10,000+ SKUs and `EXPLAIN (ANALYZE, BUFFERS)` shows sequential-scan pressure.
