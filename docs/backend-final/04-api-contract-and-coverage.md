# 04 — API Contract & Endpoint Coverage

- **Canonical Registry:** `docs/backend-final/endpoint-coverage.json` (`269` endpoints across `22` route files).
- **Standardized Envelope:** `standardizeApiResponseMiddleware` in `backend/src/app.ts` preserves `{ data, status, meta }` / `{ success, data, meta }` with correlation IDs and safe `BigInt` serialization.
- **Frontend Consumer Alignment:** `218/218` typed frontend API calls (`docs/frontend-functional/api-coverage.json`) match mounted backend routes with `0` unmatched calls.
- **Negative Contract Checks:** Verified `401` on unauthenticated protected routes, `403` on cross-role access, `404 ROUTE_NOT_FOUND` on unknown routes, and `422` on Zod validation failures.
