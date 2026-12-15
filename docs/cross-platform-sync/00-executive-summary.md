# BREZZA-WEB-MOBILE-SYNC-001 — Cross-Platform Integration & Real-Time Synchronization

**Date:** 2026-12-15  
**Scope:** React 19 Web Frontend, Flutter Android/iOS Mobile App, Express 5 / Prisma 7 / PostgreSQL Backend.

## 1. Single Backend Source of Truth & Contract Parity
- Automated parity gate (`backend/tests/unit/cross-platform-contract-parity.test.ts`) scans every `/api/v1/*` endpoint invoked by Flutter `mobile/lib/**` and verifies it matches a real mounted backend route prefix in `backend/src/routes/routes.config.ts`.
- Verified Prisma ↔ Frontend (`domain.enum.ts`) enum parity (`enum-contract-sync.test.ts`) and 1:1 Web ↔ Mobile 10-state connection/sync contract (`ConnectionSyncState` ↔ `SyncStatus`).

## 2. Canonical 10-State Connection & Synchronization Model
Shared identically across `frontend/src/lib/sync/sync-state.ts` and `mobile/lib/core/synchronization/sync_status.dart` with English & Nepali labels:
`connecting` · `connected` · `reconnecting` · `offline` · `staleData` · `syncPending` · `syncProcessing` · `syncFailed` · `conflictDetected` · `syncCompleted`.

## 3. Deduplication, Ordering, Cache & Offline Safety
- **Bounded LRU Event Deduplication & Monotonic Sequence Guard:** Implemented in both `SyncManager.acceptEvent()` (Mobile) and `createEventDeduplicator()` (Web), rejecting duplicate event IDs and out-of-order stale sequence numbers.
- **Targeted Cache Invalidation:** `mapSyncEntityToQueryKeys()` invalidates only affected domain keys (`order/kot`, `table`, `payment/refund`, `menu`, `inventory`, `approval`, `customer/udharo`) without nuking the entire cache, and always refetches authoritative PostgreSQL financial totals.
- **Offline & Payment Safety:** Committed offline cash operations in Drift/Dexie outbox are never discarded on session reset or transient failures; digital payment settlement never trusts event/redirect callbacks alone without authoritative backend verification.
- **Bounded Reconnect Backoff & Cleanup:** `RealtimeService` uses capped exponential backoff (`1s → 2s → 4s → ... → 30s`) and cancels timers/listeners cleanly on `dispose()`.

## 4. Verification Results
- **Backend:** `npm run build` PASS; `16/16` unit tests across `6` suites PASS (including `cross-platform-contract-parity.test.ts`).
- **Frontend:** `npm run lint` (`0` errors/warnings); `npm run build` PASS.
- **Mobile:** `flutter analyze` (`0` errors/warnings); `flutter test` `32/32` PASS (including `sync_realtime_test.dart`, `error_normalizer_test.dart`, and `responsive_layout_test.dart`).

## 5. Externally Blocked Items
- Physical multi-device iOS/Android lab tests and live hosted multi-instance Redis pub/sub latency benchmarks require provisioned staging/device infrastructure outside this local workspace.
