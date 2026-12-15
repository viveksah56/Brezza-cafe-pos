# REF-004 — React Version & Compatibility Audit

- **React:** `19.3.1`
- **React DOM:** `19.3.1`
- **TypeScript:** `~6.0.3` (`erasableSyntaxOnly: true` enabled in `frontend/tsconfig.app.json`)
- **Vite:** `8.4.0`
- **ESLint:** `10.15.0` with `eslint-plugin-react-hooks ^7.1.1` (React Compiler rules active)
- **Supported Stable React 19 APIs Verified:** `useActionState`, `useFormStatus`, `useOptimistic`, `use`, `useTransition`, `useDeferredValue`, `useId`, `useSyncExternalStore`, `useEffectEvent`, Context `<Provider value={...}>` shorthand (`<AuthContext value={value}>`).
- **Experimental/Canary APIs:** None used. Next.js/RSC migration intentionally not performed.
