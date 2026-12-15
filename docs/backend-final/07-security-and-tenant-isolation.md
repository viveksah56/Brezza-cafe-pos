# 07 — Security & Multitenant Isolation

Verified by `tests/integration/phase1-foundation.test.ts` (**4/4 PASS**) and `tests/integration/phase7-production-readiness.test.ts` (**8/8 PASS**):
- **PostgreSQL `FORCE ROW LEVEL SECURITY`:** Active on tenant-scoped tables under restricted non-superuser role `chiyapos_runtime`, verified across pooled transactions (`T01-T05, T07, T09-T12`, `SEC-008`).
- **Authentication & Sessions:** Argon2 hashing, JWT access tokens, refresh token rotation + reuse detection, PIN lockout, device credentials, and user deactivation (`T15-T19`).
- **Authorization & Anti-Spoofing:** Tenant/outlet scope enforcement, RBAC across Platform Admin / Owner / Manager / Cashier / Waiter / Barista / Accountant, and header spoofing rejection (`T06, T08, T13, T14, T22`).
- **HTTP Hardening (`backend/src/app.ts`):** Explicit `trust proxy`, `x-powered-by` disabled, Helmet headers, strict CORS allowlist (`403 CORS_FORBIDDEN`), `256kb` JSON body limit, durable rate limiters (`/auth/login`, `/auth/pin-login`, `/auth/refresh`), and audit log secret redaction.
- **Dependency Hygiene:** `npm audit --omit=dev` = **`0` vulnerabilities**.
