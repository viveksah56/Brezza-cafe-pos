# Prioritized Remaining Tasks (Post-Remediation)

# P0 — Critical

(None — 0 confirmed P0 defects.)

# P1 — Before launch

- [x] TEST-P1-001 — Fixed `phase1-foundation.test.ts` hang (`after()` closes HTTP `server.closeAllConnections()` + `prisma.$disconnect()`; `npm run test:phase1` passes 4/4 in 1.28s).
- [x] LIST-MIGRATE-002 — Migrated `/admin/users`, `/admin/devices`, `/platform/billing/invoices`, and `/tenant/staff` + `AdminUsersPage`, `DevicesSyncPage`, `SaasBillingPage`, `StaffRolesPage` to server-side pagination (`useListQueryState`, `DataTable mode="server"`, `keepPreviousData`, `AbortSignal`).
- [ ] FLUTTER-API-001 (Partial) — Wired `LoginPage`, `PinLoginPage`, `PosTerminalPage`, `ShiftManagementPage`, `UdharoLedgerPage`, `MultiOutletPage`, and `PaymentTerminalPage` to live repositories and removed empty `onPressed: () {}` handlers; remaining 11 secondary Flutter pages (`KdsPage`, `TablesPage`, `OrderHistoryPage`, `MenuManagementPage`, `InventoryStockPage`, `PurchaseOrderPage`, `CustomersLoyaltyPage`, `ExpenseTrackingPage`, `TaxCompliancePage`, `ReportsAnalyticsPage`) still need live repository wiring + `flutter analyze`/`flutter test` on a Flutter-equipped host.
- [ ] INFRA-001 (Partial) — Aligned `backend/Dockerfile` `HEALTHCHECK` to `${PORT:-8000}`; full `docker compose -f compose.production.yml` runtime smoke test remains unexecuted.

# P2 — Improvements

- [ ] FE-CONSOLE-001 — React `<script>` tag console warning in Vite dev mode (`react-dom_client.js:6609`).

# P3 — Deferred

- [ ] IRD-CBMS-001 — Live government IRD/CBMS API submission.
- [ ] LOYALTY-UDHARO-PLAN-001 — Enable `loyaltyUdharo` feature flag in `FEATURE_REGISTRY`.
- [ ] PUBLIC-API-001 — Enable `publicApi` feature flag in `FEATURE_REGISTRY`.

# External blockers

- [ ] EXT-001 — Flutter/Dart SDK (+ Xcode/Android SDK) unavailable on host.
- [ ] EXT-002 — Live Nepal payment gateway merchant credentials & thermal ESC/POS printer hardware.
- [ ] EXT-003 — Production domain, TLS certificates, and production SMTP credentials.
