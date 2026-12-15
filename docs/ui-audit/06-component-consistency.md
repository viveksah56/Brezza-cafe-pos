# UI-AUDIT-001 — Component Consistency (`06`)

All 26 primary routes (`PUB-01..03`, `ADM-01..10`, `OWN-01..13`) share Breeze `AppSidebarLayout`, `PageHeader`, `StatusBadge`, `DataTable`, `FilterBar`, `SearchInput`, `LoadingState`, `ErrorState`, and `EmptyState` without modifying root `frontend/src/components/ui/*`.
