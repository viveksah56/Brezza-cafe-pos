# REF-002 — Shared Hooks & Utilities

## Reusable Hooks (`frontend/src/hooks/`)
- `use-debounce.ts` — `useDebounce<T>(value, delayMs = 250)` with timer cleanup on unmount/change.
- `use-disclosure.ts` — `useDisclosure(initialOpen = false)` returning `{ isOpen, open, close, toggle, setIsOpen }`.
- `use-online-status.ts` — `useOnlineStatus()` subscribing to `window` `online`/`offline` events with cleanup.
- `use-pagination.ts` — `usePagination(initialPageSize = 10)` returning `{ pagination, setPagination, resetPage }`.
- Existing: `use-mobile.ts`, `use-highlighted-code.ts`.

## Shared Utilities
- Frontend: `lib/money/paisa.ts` (integer-paisa formatting), `lib/dates/bs-calendar.ts` (Bikram Sambat & Asia/Kathmandu), `lib/rbac.ts`, `lib/enums/domain.enum.ts`, `lib/audit-actions.ts`.
- Backend: `src/utils/pagination.ts` (`parsePagination`, `buildPaginationMeta` — 2/2 unit tests passing), `src/utils/format-currency.ts`, `src/utils/format-date.ts`, `src/utils/password.ts`, `src/utils/payment-reference.ts`, `src/utils/slug.ts`.
