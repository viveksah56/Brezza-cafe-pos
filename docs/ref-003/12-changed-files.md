# REF-003 — Changed & Added Files

## Docs Consolidation
- Combined `doc/chiyapos-design-system-v2.md`, `doc/chiyapos-phase-5-implementation-prompt.md`, and `doc/product-and-technical-spec.md` into `docs/` and removed `doc/`.

## Frontend Added / Modified
- `frontend/src/lib/search/search.config.ts` (`SEARCH_CONFIG`, `QUERY_FRESHNESS`)
- `frontend/src/lib/search/normalize-search.ts` (`normalizeDigits`, `normalizeSearch`, `normalizeIdentifier`, `normalizeNepalPhoneSearch`)
- `frontend/src/hooks/use-debounce.ts` (`useDebounce`, `useDebouncedCallback` with `{ call, cancel, flush }`)
- `frontend/src/hooks/use-throttle.ts` (`useThrottle`)
- `frontend/src/hooks/use-search.ts` (`useSearch`)
- `frontend/src/components/shared/form/search-input.tsx` (`SearchInput`)
- `frontend/src/components/shared/saas/filter-bar.tsx` (reuses `SearchInput`)
- `frontend/src/features/customers/api/customers.api.ts` (`AbortSignal` forwarding)
- `frontend/src/features/audit/api/audit.api.ts` (`AbortSignal` forwarding)
- `frontend/src/features/audit/pages/audit-security-page.tsx` (`({ signal }) => fetchAuditEvents(..., signal)`)

## Backend Added
- `backend/src/utils/search.ts` (`SEARCH_LIMITS`, `normalizeNepaliDigits`, `normalizeSearchQuery`, `normalizeSearchIdentifier`, `resolveSortField`, `resolveSortDirection`)
- `backend/tests/unit/search.test.ts` (4/4 passing)
