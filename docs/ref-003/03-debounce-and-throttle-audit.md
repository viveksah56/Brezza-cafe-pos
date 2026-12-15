# REF-003 — Debounce & Throttle Audit

- **Typing Responsiveness:** Controlled inputs update synchronously; only normalized search execution / network triggers are debounced (`SEARCH_CONFIG.DEBOUNCE_MS = 300`, `PRODUCT_DEBOUNCE_MS = 150`).
- **Critical Operations Excluded:** Payment settlement, refund submission, order creation, and POS quantity buttons are never debounced or throttled.
- **React Compiler Compliance:** `useDebouncedCallback` uses `useMemo(() => ({ call: run, cancel, flush }), ...)` with zero `react-hooks/immutability` or `react-hooks/refs` violations.
