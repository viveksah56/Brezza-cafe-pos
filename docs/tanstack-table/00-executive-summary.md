# BREZZA-TANSTACK-INTENT-001 — Executive Summary

- **Installed TanStack Packages (`frontend/package.json`):**
  - `@tanstack/react-table@9.3.1`
  - `@tanstack/table-core@9.3.1`
  - `@tanstack/react-query@5.108.6`
  - `@tanstack/match-sorter-utils@9.2.6`
- **TanStack Intent Integration:**
  - Verified `npx --yes @tanstack/intent@latest list` discovers **8 intent-enabled packages, 23 skills** (including `@tanstack/react-table#getting-started`, `@tanstack/table-core#core`, `#table-features`, `#table-state`, `#custom-features`, `#migrate-v8-to-v9`, and `@tanstack/match-sorter-utils#fuzzy-ranking`).
  - Loaded `@tanstack/react-table#getting-started` and `@tanstack/table-core#table-features` and added the `<!-- intent-skills:start -->` block + `Brezza DataTable Engineering Rules` to root [AGENTS.md](file:///Users/bibeksah/Documents/bibek-project/cafe-pos/AGENTS.md).
- **Shared Table Architecture:**
  - Created [use-app-table.ts](file:///Users/bibeksah/Documents/bibek-project/cafe-pos/frontend/src/hooks/use-app-table.ts) using TanStack Table **v9.3.1** (`tableFeatures`, `useTable`, `rowSortingFeature`, `rowPaginationFeature`, `rowSelectionFeature`, `columnVisibilityFeature`, `createSortedRowModel`, `createPaginatedRowModel`, `sortFn_alphanumeric`).
  - Enhanced canonical [data-table.tsx](file:///Users/bibeksah/Documents/bibek-project/cafe-pos/frontend/src/components/shared/saas/data-table.tsx) with row selection checkboxes, select-all/indeterminate state, column alignment, and optional `enableColumnVisibility`.
  - Updated [app-pagination.tsx](file:///Users/bibeksah/Documents/bibek-project/cafe-pos/frontend/src/components/shared/pagination/app-pagination.tsx) using `@/components/ui/pagination` primitives and Base UI `Select`.
