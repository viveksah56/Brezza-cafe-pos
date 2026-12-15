# Issue Tracker (`FE-INTEGRATION-FINAL-001`)

| ID | Description | Status | Resolution |
|---|---|---|---|
| ISS-001 | `ROL-04` (`barista`) & `ROL-05` (`waiter`) lacked seeded credentials | `COMPLETE_VERIFIED` | Added `BARISTA` and `WAITER` to `backend/src/seeder/users.seeder.ts`; verified `9/9` in `role-logins.spec.ts`. |
| ISS-002 | 7 remaining feature tables used hand-rolled markup | `COMPLETE_VERIFIED` | Migrated all 7 to `DataTable` + `TableActionButton` + `usePagination`; `role-permissions-matrix.tsx` retained as 2D capability matrix. |
| ISS-003 | Payment gateway buttons lacked official brand logos | `COMPLETE_VERIFIED` | Added `khalti`, `esewa`, `fonepay`, `nepalpay` SVGs + `<PaymentGatewayLogo />` in checkout & settings. |
| ISS-004 | Multi-session login reuse on same Playwright `page` caused Test 3 timeout | `COMPLETE_VERIFIED` | Isolated owner session in `browser.newContext()` in `deep-dialogs-and-negative.spec.ts`; verified `3/3` pass. |
