# REF-004 — Hook Migration Matrix

| Original Implementation | New React 19 API | File Location | Reason |
| :--- | :--- | :--- | :--- |
| `useState` + `useEffect` `online`/`offline` listeners | `useSyncExternalStore` | `frontend/src/hooks/use-online-status.ts` | Eliminates effect boilerplate, provides `getServerSnapshot` & tear-free external store reads |
| `useContext(AuthContext)` | `use(AuthContext)` | `frontend/src/context/auth-store-context.ts` | Aligns with React 19 `use` API |
| `useMutation` + `onSubmit` for Café Profile | `useActionState` + `useFormStatus` | `frontend/src/features/setup/pages/setup-page.tsx` | Declarative pending state, Zod field errors, accessible `FormActionFeedback` |
| Synchronous tab switch & client filter | `useTransition` + `useDeferredValue` | `frontend/src/features/audit/pages/audit-security-page.tsx` | Keeps tab controls and search input responsive during server-backed audit queries |
