# OPT-008 / OPT-009 / OPT-011 — API, Query & Cache Audit

- **TanStack Query (`frontend/src/app/providers/query-provider.tsx`):**
  - `staleTime: 60_000`, `gcTime: 300_000`, `refetchOnWindowFocus: false`, `refetchOnReconnect: true`, `retry: shouldRetry` (skips 4xx retries, caps 5xx at 2 retries with exponential backoff), `mutations.retry: 0`.
  - `auth-context.tsx` calls `queryClient.clear()` on logout and session reset to prevent cross-tenant cache leakage.
- **Express 5 Security & Rate Limits (`backend/src/app.ts`):**
  - `requestContextMiddleware`, `helmetMiddleware`, strict CORS origin allowlist, `express.json({ limit: "256kb" })`, durable PostgreSQL rate limiters on `/auth/login` and `/auth/pin-login`.
