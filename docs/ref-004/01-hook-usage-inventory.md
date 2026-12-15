# REF-004 — Hook Usage Inventory

- **Custom Hooks (`frontend/src/hooks/`):**
  - `useOnlineStatus` — Upgraded from `useEffect` + `useState` to `useSyncExternalStore`.
  - `useDebounce` & `useDebouncedCallback` — Timer cleanup, ref-safe latest callback, React Compiler clean.
  - `useThrottle`, `useSearch`, `useDisclosure`, `usePagination`, `useMobile`, `useHighlightedCode`.
- **Context Consumers (`frontend/src/context/`):**
  - `AuthContext` already uses `<AuthContext value={value}>` shorthand (`auth-context.tsx`).
  - `useAuth()` in `auth-store-context.ts` migrated from `useContext(AuthContext)` to `use(AuthContext)`.
- **Form Actions (`frontend/src/components/shared/form/`):**
  - `action-state.ts`, `action-submit-button.tsx` (`useFormStatus`), `form-action-feedback.tsx`, adopted in `SetupPage` (`useActionState` for Café Profile).
