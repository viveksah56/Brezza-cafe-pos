# ChiyaPOS Phase 7 — Security & ASVS Matrix (`SEC-006`, `SEC-007`)

| Control | Implementation | Verification | Status |
| :--- | :--- | :--- | :--- |
| Security Headers (Helmet + Nginx) | `helmetMiddleware` in `backend/src/app.ts` + `infra/nginx/default.conf` | `test:phase7` (`SEC-006`): `x-content-type-options: nosniff`, `x-frame-options: SAMEORIGIN`, `x-powered-by` stripped | PASS |
| Strict CORS Allowlist | `CORS_ORIGIN` validated in `env.ts`; wildcard `*` forbidden in `production` | `test:phase7` (`SEC-006`): disallowed origin `https://evil-attacker.example.com` receives 403 `CORS_FORBIDDEN` without `access-control-allow-origin` | PASS |
| AuthN Enforcement | JWT access/refresh + cookie parser + `AUTH_REQUIRED` middleware | `test:phase7` (`SEC-007`): `/pos/orders`, `/admin/overview`, `/reports/daily-summary`, `/customers` return `401` unauthenticated | PASS |
| Non-Owner DB Role & Forced RLS | `chiyapos_runtime` (`rolsuper=false`, `rolbypassrls=false`), `FORCE ROW LEVEL SECURITY` | `test:phase7` (`SEC-008`): verified on `cafe_orders`, `order_items`, `payments`, `customers`, `ingredients` | PASS |
| Production Env Safety Guards | `envSchema.superRefine` in `backend/src/config/env.ts` | `test:phase7` (`OPS-008`): `ALLOW_UNSAFE_LOCAL_PRICING=false`, `ALLOW_UNVERIFIED_DIGITAL_SETTLEMENT=false` | PASS |
