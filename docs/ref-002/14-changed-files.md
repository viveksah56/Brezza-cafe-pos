# REF-002 — Changed & Added Files

## Added Frontend Files
- `frontend/src/hooks/use-debounce.ts`
- `frontend/src/hooks/use-disclosure.ts`
- `frontend/src/hooks/use-online-status.ts`
- `frontend/src/hooks/use-pagination.ts`
- `frontend/src/components/shared/saas/data-table.tsx`
- `frontend/src/components/shared/saas/filter-bar.tsx`
- `frontend/src/components/shared/saas/row-actions.tsx`
- `frontend/src/components/shared/saas/form-dialog.tsx`
- `frontend/src/components/shared/saas/loading-state.tsx`
- `frontend/src/components/shared/saas/error-state.tsx`
- `frontend/src/components/shared/saas/offline-banner.tsx`
- `frontend/src/components/shared/saas/page-container.tsx`
- `frontend/src/components/shared/saas/section-card.tsx`
- `frontend/src/components/shared/saas/dashboard-grid.tsx`
- `frontend/src/lib/api/query-keys.ts`
- `frontend/src/lib/api/types.ts`

## Modified Frontend Files
- `frontend/src/components/shared/saas/status-badge.tsx` (generic `StatusBadge<TStatus>`)
- `frontend/src/features/audit/pages/audit-security-page.tsx` (migrated to `PageContainer`, `SectionCard`, `FilterBar`, `DataTable`, `LoadingState`, `EmptyState`, `useDebounce`, `usePagination`, `queryKeys`)

## Added Backend Files
- `backend/src/utils/pagination.ts`
- `backend/tests/unit/pagination.test.ts`
