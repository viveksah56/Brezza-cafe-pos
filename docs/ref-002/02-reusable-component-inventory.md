# REF-002 — Reusable Component Inventory

## Shared SaaS / Layout / State Primitives (`frontend/src/components/shared/saas/`)
- `data-table.tsx` — Generic `DataTable<TData>` with sorting, pagination, loading, error retry, empty state, and accessible `<caption>` / `aria-sort`.
- `filter-bar.tsx` — Responsive `FilterBar` with search input, filter slots, and reset button.
- `row-actions.tsx` — Typed `RowActions<TData>` with `disabled` / `hidden` / `destructive` variants.
- `form-dialog.tsx` — `FormDialog` with `isSubmitting` duplicate-submission guard.
- `page-container.tsx` — `PageContainer` (`narrow | default | wide | full`).
- `section-card.tsx` — `SectionCard` with `title`, `description`, `actions`, `min-w-0`.
- `dashboard-grid.tsx` — `DashboardGrid` (`2 | 3 | 4` responsive columns).
- `loading-state.tsx` — `LoadingState` (`role="status"`, `aria-live="polite"`).
- `error-state.tsx` — `ErrorState` (`role="alert"`, retry action).
- `offline-banner.tsx` — `OfflineBanner` powered by `useOnlineStatus`.
- `status-badge.tsx` — Generic `StatusBadge<TStatus extends string = string>`.
- Existing: `page-header.tsx`, `stat-card.tsx`, `empty-state.tsx`, `confirm-dialog.tsx`, `role-route-guard.tsx`, `form/*`.
