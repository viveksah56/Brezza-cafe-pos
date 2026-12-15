# Targeted Next Implementation Prompt (Actual Remaining Tasks Only)

Execute only the remaining unverified/partial tasks identified by `BREZZA-BUSINESS-LOGIC-AUDIT-001`:

## Phase 1 — Remaining Backend & Test Fixes
- **`TEST-P1-001`:** Fix `backend/tests/integration/phase1-foundation.test.ts` so `after()` closes `server`, `pg.Pool`, and `PrismaClient` cleanly (`npm run test:phase1` exits 0 in <15s).
- **`LIST-MIGRATE-002` (Backend):** Add `parseOffsetPagination`, `buildStandardPaginationMeta`, `resolveAllowedSort`, and `normalizeSearchText` to `GET /api/v1/admin/users`, `GET /api/v1/admin/devices`, `GET /api/v1/platform/billing/invoices`, and `GET /api/v1/tenant/staff`.

## Phase 2 — Remaining Web Frontend Pagination
- **`LIST-MIGRATE-002` (Frontend):** Migrate `AdminUsersPage`, `DevicesSyncPage`, `SaasBillingPage`, `StaffRolesPage`, and `OrderHistoryDrawer` to `useListQueryState` + `DataTable mode="server"` + `keepPreviousData` + `AbortSignal`.
- **`FE-CONSOLE-001`:** Remove the React `<script>` tag console warning (`react-dom_client.js:6609`) on `/admin/*`.

## Phase 3 — Flutter Live API Integration
- **`FLUTTER-API-001`:** Wire `AuthRepository` into `LoginPage` & `PinLoginPage`; wire live Riverpod + Dio repositories (`PaginationController<T>`, `AppPaginatedList<T>`, `AppSearchField`) into `PosTerminalPage`, `KdsPage`, `TablesPage`, `OrderHistoryPage`, `PaymentTerminalPage`, `ShiftManagementPage`, `MenuManagementPage`, `InventoryStockPage`, `PurchaseOrderPage`, `CustomersLoyaltyPage`, `UdharoLedgerPage`, `ExpenseTrackingPage`, `TaxCompliancePage`, `ReportsAnalyticsPage`, and `MultiOutletPage`; remove empty `onPressed: () {}` handlers.
- Verify with `dart format --output=none --set-exit-if-changed .`, `flutter analyze`, and `flutter test` on a host with the Flutter SDK installed.

## Phase 4 — Infrastructure & Production Qualification
- **`INFRA-001`:** Align `backend/Dockerfile` (`EXPOSE`) with `compose.production.yml` (`PORT=3000`) and run a full `docker compose -f compose.production.yml up` smoke test.
