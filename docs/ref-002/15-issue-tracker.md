# REF-002 — Issue Tracker

| ID | Description | Resolution |
| :--- | :--- | :--- |
| REF2-01 | `@tanstack/react-table` v9 triggers React Compiler `incompatible-library` warning and v9 type churn | Replaced with zero-warning strongly typed `DataTable<TData>` in `data-table.tsx` |
| REF2-02 | `audit-security-page.tsx` used hand-rolled `<table>`, inline skeletons, and local container classes | Migrated to `DataTable`, `FilterBar`, `SectionCard`, `PageContainer`, `queryKeys` |
| REF2-03 | Remaining 8 feature `<table>` instances (`hq-command-page`, `inventory-panels`, `menu-management-page`, `role-permissions-matrix`, `login-device-access-log`, `staff-roles-page`) | Documented for incremental migration to `DataTable<TData>` |
| REF2-04 | Automated Playwright + axe-core + Lighthouse multi-viewport run | Deferred to CI/staging browser runner |
