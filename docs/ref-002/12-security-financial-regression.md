# REF-002 — Security & Financial Regression

- **PostgreSQL RLS & Non-Owner Runtime Role:** Verified active (`rolsuper = false`, `rolbypassrls = false`, `FORCE ROW LEVEL SECURITY` on `cafe_orders`, `order_items`, `payments`, `customers`, `ingredients`) in `test:phase7` (`SEC-008`).
- **Financial & Pricing Invariants:** `ALLOW_UNSAFE_LOCAL_PRICING=false` and `ALLOW_UNVERIFIED_DIGITAL_SETTLEMENT=false` verified in `test:phase7` (`OPS-008`), with BigInt integer-paisa pricing intact.
- **Unauthenticated Access & CORS:** Protected routes return `401 AUTH_REQUIRED`, Helmet security headers are present, and disallowed CORS origins are rejected (`403 CORS_FORBIDDEN`).
- **Frontend Cache Isolation:** `queryKeys` factory scopes React Query caches by `{ tenantId, outletId }`.
