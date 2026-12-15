# Security Report (`21-security-report.md`)

- **Dependency Vulnerability Scan (`npm audit --omit=dev`):**
  - Backend production dependencies: `0` vulnerabilities (`info: 0, low: 0, moderate: 0, high: 0, critical: 0`).
  - Frontend production dependencies: `0` vulnerabilities (`info: 0, low: 0, moderate: 0, high: 0, critical: 0`).
- **Exposed Credential Scan:** `0` matches for AWS keys (`AKIA...`), PEM private keys, or live Stripe/provider secret keys across `backend/src`, `frontend/src`, `infra`, and `compose.production.yml`.
- **Runtime Security Controls Verified:**
  - PostgreSQL `FORCE ROW LEVEL SECURITY` on `87/87` tenant-owned tables; `chiyapos_runtime` is non-superuser (`rolsuper=false`, `rolbypassrls=false`).
  - Phase 7 security tests (`8/8` pass): Helmet headers, `X-Powered-By` stripped, disallowed CORS returns `403 CORS_FORBIDDEN`, unauthenticated requests return `401 AUTH_REQUIRED`, unsafe pricing/digital bypass flags disabled.
  - RBAC negative-path E2E (`deep-dialogs-and-negative.spec.ts`): `401` unauthenticated & `403` cashier on `/api/v1/admin/overview`.
