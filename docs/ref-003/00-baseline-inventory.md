# REF-003 — Baseline Inventory

- **Workspace:** `/Users/bibeksah/Documents/bibek-project/cafe-pos`
- **Docs Consolidation:** Combined `doc/` (`chiyapos-design-system-v2.md`, `chiyapos-phase-5-implementation-prompt.md`, `product-and-technical-spec.md`) into `docs/` and removed `doc/`.
- **Baseline Search Surface:**
  - `frontend/src/components/shared/form/search-select.tsx` existed; no shared `SearchInput` with IME composition, Escape clear, loading indicator, or shortcut hint.
  - `frontend/src/hooks/use-debounce.ts` had value-only debounce; lacked `useDebouncedCallback` (`cancel`/`flush`), `useThrottle`, and `useSearch`.
  - Feature APIs (`customers.api.ts`, `audit.api.ts`) did not forward `AbortSignal` to Axios.
