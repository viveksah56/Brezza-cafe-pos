# REF-004 — Concurrent Rendering Report

- **`useTransition`:** Applied to tab switching in `audit-security-page.tsx` (`startTabTransition`) with `aria-busy={isTabPending}`, keeping controls responsive.
- **`useDeferredValue`:** Applied to `deferredSearch` in `audit-security-page.tsx` alongside `useDebounce(250ms)` and server-side `GET /api/v1/audit/events?q=...` + `placeholderData: (prev) => prev`.
- **Input Responsiveness:** Controlled text inputs are never wrapped in `useTransition`.
