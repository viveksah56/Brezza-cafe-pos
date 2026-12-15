# OPT-012 — Offline Performance & Recovery

- **Dexie IndexedDB (`local-db.ts`):** Tenant/outlet/device-scoped DB with indexed `eventId`, `clientOrderUuid`, `sequence`, `status`, `nextAttemptAt`.
- **Single-Worker Lock (`sync-engine.ts`):** `navigator.locks.request` prevents duplicate concurrent outbox pushes across tabs; exponential backoff with jitter (`computeBackoffMs`).
- **Static-Shell Service Worker (`public/sw.js`):** Caches static shell & `.woff2` fonts only; bypasses `/api/` and auth.
