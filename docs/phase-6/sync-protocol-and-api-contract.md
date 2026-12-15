# Phase 6 — Sync Protocol & API Contract

Mounted at `/api/v1/sync` (`backend/src/modules/sync/routes/sync.routes.ts`):
- `POST /devices/:id/offline-lease` — Issues HMAC-SHA256 signed 8-hour (configurable) offline capability lease.
- `GET /bootstrap` — Returns outlet-scoped catalog, tax config (`vatRateBp`, `serviceChargeBp`), and initial `SyncChange` cursor.
- `POST /push` — Processes up to 50 `SyncEvent`s per batch with per-event transactions, SHA-256 canonical digest verification, and durable `SyncReceipt` results (`applied`, `duplicate`, `conflict`, `quarantined`).
- `GET /pull` — Cursor-paginated committed `SyncChange` feed (`since`, `limit`).
- `POST /heartbeat` — Records `DeviceSyncState` telemetry and clock skew check.
- `GET /status`, `GET /conflicts`, `POST /conflicts/:id/resolve` — Monitoring and manager/owner conflict resolution.
