# Release & Pilot Decisions (`BREZZA-PILOT-001`)

| Scope | Decision | Rationale |
|---|---|---|
| **Internal synthetic simulation** | **GO** | `phase1`, `phase2`, `phase3`, `phase5`, `phase6`, `phase7`, `subscription-master`, `list-optimization`, `db:seed:verify` (`reconciled: true`), `check-contrast.mjs` (`138/138`), and Playwright E2E (`3/3`, 0 axe violations) all pass. |
| **Real café pilot** | **CONDITIONAL_GO** | Software is ready for staging/supervised pilot once `INFRA-001`, `EXT-002` (printer), `EXT-003` (hosting/backup), and `EXT-PILOT-001` (participant consent) are provisioned. |
| **Web cash POS** | **GO** | Cash checkout, shifts, tables, KDS, receipts, and server pagination verified. |
| **Digital payments** | **CONDITIONAL_GO** | Backend verification & idempotency verified; live gateway settlement gated on `EXT-002`. |
| **Inventory** | **GO** | Recipe consumption, POs, transfers, and stock counts verified in `phase5`. |
| **Multi-outlet operations** | **GO** | Outlet isolation, overrides, and stock transfers verified. |
| **Subscription management** | **GO** | Dynamic plan builder, immutable versions, quota enforcement, invoice details/receipts, `exceljs` + `pdfkit` reports verified (`200 OK`). |
| **Offline operations** | **GO** (Web) / **NOT_VERIFIED** (Flutter) | Web IndexedDB/outbox sync verified in `phase6`; Flutter offline SQLite gated on `EXT-001`. |
| **Android** | **NO_GO** | Blocked on `EXT-001` (Flutter/Android SDK not installed on host). |
| **iOS** | **NO_GO** | Blocked on `EXT-001` (Flutter/Xcode builds & device testing not executed). |
| **Commercial launch** | **NO_GO** | Blocked on real café pilot UAT (`EXT-PILOT-001`), `INFRA-001`, `EXT-002`, and `EXT-003`. |
