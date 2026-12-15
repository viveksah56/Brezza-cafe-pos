# REF-004 — React Compiler Evaluation

- **ESLint React Compiler Rules Active:** `eslint-plugin-react-hooks ^7.1.1` enforces `react-hooks/immutability` and `react-hooks/refs`.
- **Compatibility Fixes Applied:**
  - `DataTable<TData>` avoids `@tanstack/react-table` v9's `incompatible-library` warning.
  - `useDebouncedCallback` returns `{ call, cancel, flush }` via `useMemo` with zero ref-access or immutability violations.
- **Babel/Vite Compiler Plugin:** Kept optional (`babel-plugin-react-compiler` not added) since ESLint compiler diagnostics already pass at `0 errors, 0 warnings` and `vite build` completes in `297ms`.
