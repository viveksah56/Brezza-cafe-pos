# REF-002 — API & React Query Standardization

- **Centralized Axios Client (`frontend/src/lib/api/http-client.ts`):**
  - `baseURL` from `VITE_API_URL`, `timeout: 15_000`, `withCredentials: true`.
  - Single-flight `/auth/refresh` deduplication (`refreshPromise`) preventing concurrent refresh storms.
  - `ApiError` normalization preserving `errorCode`, `errors`, `requestId`, `path`, and `timestamp`.
- **Feature API Ownership:** All 17 `*.api.ts` files remain inside their respective `frontend/src/features/*/api/` folders.
- **Tenant- & Outlet-Scoped Query Keys (`frontend/src/lib/api/query-keys.ts`):**
  - `queryKeys` factory scopes `pos`, `customers`, `audit`, `hq`, and `staff` by `{ tenantId, outletId }` to prevent cross-tenant/cross-outlet cache leakage.
  - Adopted in `audit-security-page.tsx` (`queryKeys.audit.logs(...)`).
- **Standard Pagination Types (`frontend/src/lib/api/types.ts`):**
  - `PaginationMeta` and `PaginatedResponse<TData>`.
