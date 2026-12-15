# FE-INTEGRATION-001 — Frontend-Backend API, CRUD & Cache Synchronization (`03`–`09`)

- **Axios Infrastructure (`frontend/src/lib/api/http-client.ts`):** `withCredentials: true`, `15_000ms` timeout, single-flight `/auth/refresh` deduplication, `ApiError` normalization, `AbortSignal` cancellation (`customers.api.ts`, `audit.api.ts`).
- **React Query Cache Scoping (`frontend/src/lib/api/query-keys.ts`):** Scoped by `{ tenantId, outletId }` to prevent cross-tenant/cross-outlet cache leakage.
- **Verified End-to-End Persistence (`frontend/tests/e2e/fe-integration.spec.ts`):**
  1. `SetupPage` (`PATCH /api/v1/tenant` via React 19 `useActionState` + reload verification).
  2. `PosTerminalPage` (`POST /api/v1/pos/orders` `201`, `Collect Payment`, `PaymentGatewayLogo` images, Cash settlement, `History & Void Drawer` shadcn `Sheet`).
  3. `MenuManagementPage` + `InventoryPanels` + `AuditSecurityPage` (`GET /api/v1/audit/events?q=login` server-side search).
  4. `PlatformAdmin` (`/admin`, `/admin/cafes/brezza-demo-cafe`, `/admin/plans`).
