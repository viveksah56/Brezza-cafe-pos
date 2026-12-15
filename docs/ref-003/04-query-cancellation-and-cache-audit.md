# REF-003 — Query Cancellation & Cache Audit

- **Axios `AbortSignal` Forwarding:**
  - `fetchCustomers(q, signal)` and `fetchCustomerDetail(customerId, signal)` in `frontend/src/features/customers/api/customers.api.ts`.
  - `fetchAuditEvents(params, signal)` and `fetchAuditAlerts(params, signal)` in `frontend/src/features/audit/api/audit.api.ts`.
  - `audit-security-page.tsx` passes `({ signal }) => fetchAuditEvents({ limit: 50 }, signal)` to TanStack Query.
- **Tenant-Safe Query Keys (`frontend/src/lib/api/query-keys.ts`):**
  - Scoped by `{ tenantId, outletId }` for `pos`, `customers`, `audit`, `hq`, and `staff`.
- **Freshness Policies (`QUERY_FRESHNESS`):**
  - `PRODUCT_CATALOG_MS: 60_000`, `CATEGORIES_MS: 300_000`, `SEARCH_RESULTS_MS: 30_000`, `DASHBOARD_STATS_MS: 30_000`, `BUSINESS_CONFIG_MS: 300_000`.
