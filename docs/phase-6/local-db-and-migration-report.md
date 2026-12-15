# Phase 6 — Local DB & Migration Report

- **Implementation:** `frontend/src/features/sync/db/local-db.ts` (`ChiyaPosLocalDb`, Dexie v1).
- **Tenant/Outlet/Device Scoping:** Database instance is scoped by `chiyapos_${tenantSlug}_${outletId}_${deviceSlug}`.
- **Tables:** `deviceContext`, `categories`, `catalogItems`, `localOrders`, `outboxEvents`, `receiptSnapshots`, `syncMetadata`.
- **Atomic Checkout:** `commitOfflineCashSale` in `outbox.service.ts` executes a single Dexie `rw` transaction across `deviceContext`, `localOrders`, `receiptSnapshots`, and `outboxEvents`.
