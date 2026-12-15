# REF-002 — Duplicate Code Audit

| Pattern / Area | Original Locations | Classification | Resolution |
| :--- | :--- | :--- | :--- |
| Hand-rolled `<table>` markup + pagination + skeleton | `audit-security-page.tsx` + 8 remaining feature tables (`hq-command-page.tsx`, `inventory-panels.tsx`, `menu-management-page.tsx`, `role-permissions-matrix.tsx`, `login-device-access-log.tsx`, `staff-roles-page.tsx`) | Globally reusable | Extracted `DataTable<TData>` + `usePagination`; migrated `audit-security-page.tsx` (8 remaining feature tables documented for staged migration) |
| Inline loading skeletons & error blocks | `audit-security-page.tsx` and feature pages | Globally reusable | Extracted `LoadingState`, `ErrorState`, `OfflineBanner` |
| Repeated page container wrappers (`mx-auto max-w-7xl space-y-6`) | `audit-security-page.tsx` and SaaS admin pages | Globally reusable | Extracted `PageContainer`, `SectionCard`, `DashboardGrid` |
| Inline search/filter bars & modal forms | Feature pages | Globally reusable | Extracted `FilterBar`, `FormDialog`, `RowActions<TData>` |
| Inline `useEffect` debouncing / modal booleans / `navigator.onLine` | Feature components | Globally reusable | Extracted `useDebounce`, `useDisclosure`, `useOnlineStatus`, `usePagination` |
| Ad-hoc React Query key arrays | `features/*/pages/*.tsx` | Globally reusable | Added tenant- & outlet-scoped `queryKeys` factory (`frontend/src/lib/api/query-keys.ts`) |
| Hardcoded `#RRGGBB` colors in features | `frontend/src/features`, `frontend/src/components/shared` | Clean (0 occurrences) | Verified 0 hardcoded hex colors in feature/shared code |
| Domain-specific POS/KDS/Pricing/Payment logic | `modules/order`, `modules/payment`, `modules/inventory`, `modules/subscription` | Intentionally separate | Preserved domain boundaries & RLS/RBAC invariants |
