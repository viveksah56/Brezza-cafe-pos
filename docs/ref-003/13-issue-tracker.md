# REF-003 — Issue Tracker

| ID | Description | Resolution |
| :--- | :--- | :--- |
| REF3-01 | `useDebouncedCallback` attaching `.cancel`/`.flush` triggered React Compiler `react-hooks/immutability` & `react-hooks/refs` | Resolved by returning `{ call, cancel, flush }` via `useMemo` |
| REF3-02 | `doc/` and `docs/` split across two top-level folders | Combined `doc/*` into `docs/` and removed `doc/` |
| REF3-03 | Remaining feature search inputs & `AbortSignal` adoption across `pos`, `inventory`, `menu`, `hq`, `staff` | Queued for incremental adoption using `SearchInput`, `useSearch`, and `queryKeys` |
| REF3-04 | Frontend Vitest fake-timer hook tests & Playwright search/a11y E2E suite | Deferred (no Vitest/Playwright runner configured in `frontend/package.json`) |
