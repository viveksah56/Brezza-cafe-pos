# Phase 6 — Remaining Tasks & External Blockers

## Completed in Repository
- Prisma schema (`sync.prisma`, `customer.prisma`, `loyalty.prisma`) + `20261207050534_phase6_sync_crm_loyalty` migration with `FORCE ROW LEVEL SECURITY`.
- Backend modules (`sync`, `customer`, `loyalty`, `localization`) with REF-001 enums/constants and Zod schemas.
- Frontend Dexie v1 local DB, atomic `commitOfflineCashSale` outbox, Web Locks `runOutboxSyncOnce` sync engine, `SyncStatusBar` in `/pos/terminal`.
- Frontend `/customers` CRM, Loyalty & Udharo management UI.
- `i18next` EN/NE translation setup, verified 2070–2090 BS converter, `Asia/Kathmandu` business date bounds, Shrawan 1 fiscal year, BigInt NPR formatting, and static-shell `/sw.js`.
- `QA-P6-001` integration & unit test suite (`test:phase6`) + full Phase 1–5 regression pass.

## Remaining / External Qualification Items
- Browser Playwright offline/multi-tab simulation & IndexedDB storage-quota eviction E2E suite (`frontend/tests/offline/`).
- Physical 58/80mm thermal ESC/POS Devanagari raster print hardware verification.
- Legal privacy compliance sign-off and IRD/CBMS fiscal certification (out of Phase 6 scope).
