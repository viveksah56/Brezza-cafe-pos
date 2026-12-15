# REF-003 — Pagination & Virtualization

- **Shared Pagination:** `DataTable<TData>` + `usePagination` on frontend; `parsePagination` + `buildPaginationMeta` on backend (`pagination.test.ts` 2/2 pass).
- **Filter Reset:** `audit-security-page.tsx` calls `resetPage()` whenever search filters change.
- **Virtualization:** Current seeded catalog/table page sizes (15–50 rows) are served with pagination (`DataTable`); heavy virtualized infinite-scroll lists (`@tanstack/react-virtual`) are not needed at current dataset sizes and can be enabled per-module when catalogs exceed 500+ unpaginated rows.
