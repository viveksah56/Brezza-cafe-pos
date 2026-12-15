# REF-004 — External Store & Effect Audit

- **`useSyncExternalStore` (`frontend/src/hooks/use-online-status.ts`):**
  - Stable module-level `subscribe`, `getSnapshot`, and `getServerSnapshot` functions.
  - Properly cleans up `online`/`offline` listeners; keeps browser connectivity separate from backend `/api/v1/health/ready` readiness.
- **`useEffectEvent`:** Evaluated and supported in React `19.3.1`; no existing WebSocket listener required forced refactoring without risking subscription regressions.
- **Unnecessary Effects:** `use-online-status.ts` `useEffect` removed; `audit-security-page.tsx` client-side filter replaced by server-side `q` query + `useMemo`.
