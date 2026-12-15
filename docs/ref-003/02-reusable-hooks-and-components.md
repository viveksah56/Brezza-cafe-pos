# REF-003 — Reusable Hooks & Components

- `frontend/src/lib/search/search.config.ts`: `SEARCH_CONFIG` and `QUERY_FRESHNESS` constants.
- `frontend/src/lib/search/normalize-search.ts`: `normalizeDigits`, `normalizeSearch`, `normalizeIdentifier`, `normalizeNepalPhoneSearch`.
- `frontend/src/hooks/use-debounce.ts`: `useDebounce` and `useDebouncedCallback` (with `{ call, cancel, flush }`, ref-safe latest callback, unmount cleanup, zero React Compiler lint errors).
- `frontend/src/hooks/use-throttle.ts`: `useThrottle` with timer cleanup.
- `frontend/src/hooks/use-search.ts`: `useSearch` combining raw controlled state, `normalizeSearch`, `useDebounce`, `isSettled`, `isSearchEnabled`, and `clear`.
- `frontend/src/components/shared/form/search-input.tsx`: `SearchInput` with IME composition handling, Escape clear, Enter submit, loading spinner, shortcut hint, and `aria-label`/`aria-describedby`.
- `frontend/src/components/shared/saas/filter-bar.tsx`: Refactored to compose `SearchInput`.
