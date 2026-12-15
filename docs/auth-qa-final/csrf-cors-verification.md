# CSRF & CORS Verification

- **CSRF Endpoint Live:** `GET /api/v1/auth/csrf` returns `HTTP 200` and sets `brezza_csrf_token` cookie (`SameSite=Lax`, `Secure` in prod); Axios interceptor attaches `X-CSRF-Token` on `POST`/`PUT`/`PATCH`/`DELETE`.
- **Strict Credentialed CORS (`backend/src/app.ts`):** Explicit allowlist only (wildcard `*` rejected; disallowed origins receive `HTTP 403 CORS_FORBIDDEN`, verified in `phase7-production-readiness.test.ts` `SEC-006`).
- **Same-Origin Production Hosting:** `infra/nginx/default.conf` and `frontend/vite.config.ts` `preview.proxy` route `/api` and `/health` same-origin.
