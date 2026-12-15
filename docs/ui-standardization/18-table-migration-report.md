# UI-STANDARD-FINAL-001 — Table Migration Report

| # | Original Location | Route | New Implementation | Migrated Actions | Status |
|---|---|---|---|---|---|
| 1 | `hq-command-page.tsx` (Outlet Performance) | `/hq` | `DataTable` + `usePagination` | `TableActionButton` (`ArrowRight`, Open Outlet) | `COMPLETE_VERIFIED` |
| 2 | `hq-command-page.tsx` (Menu Overrides) | `/hq` | `DataTable` + `usePagination` | Dynamic outlet override buttons | `COMPLETE_VERIFIED` |
| 3 | `inventory-panels.tsx` (Ingredients) | `/menu` (Ingredients tab) | `DataTable` + `usePagination` | `StatusBadge` | `COMPLETE_VERIFIED` |
| 4 | `inventory-panels.tsx` (Stock Movements) | `/menu` (Wastage tab) | `DataTable` + `usePagination` | Movement type badges | `COMPLETE_VERIFIED` |
| 5 | `menu-management-page.tsx` (Catalog) | `/menu` | `DataTable` (`onRowClick`, `getRowClassName`) + `usePagination` | `"86"` availability toggle | `COMPLETE_VERIFIED` |
| 6 | `role-permissions-matrix.tsx` (2D Matrix) | `/staff` (Matrix tab) | Justified specialized 2D permission grid | Per-role capability toggles | `JUSTIFIED_SPECIALIZED` |
| 7 | `login-device-access-log.tsx` (Access Log) | `/staff` / `/audit` | `DataTable` + `usePagination` | `StatusBadge` | `COMPLETE_VERIFIED` |
| 8 | `staff-roles-page.tsx` (Staff Directory) | `/staff` | `DataTable` (`onRowClick`, `getRowClassName`) + `usePagination` | `TableActionButton` (`KeyRound`, PIN Reset/Unlock) | `COMPLETE_VERIFIED` |

- **Audit Events Table (`audit-security-page.tsx`):** Previously migrated to `DataTable` in REF-002.
- **Total Feature Tables:** 9 (`8` migrated to `DataTable`, `1` justified specialized 2D permission matrix, `0` unjustified hand-rolled feature tables).
