# ChiyaPOS Phase 7 — API Contract Regression (`QA-002`)

- **Standard Response Envelope (`backend/src/lib/api-response.ts`):**
  - Success (`2xx`/`3xx`): `buildSuccessEnvelope` wraps payloads with `{ success: true, statusCode, data, meta, timestamp, path, requestId }`.
  - Error (`4xx`/`5xx`): Standardized error envelope with `statusCode`, `errorCode`, `message`, `requestId`.
- **Health Endpoints Added in Phase 7:**
  - `GET /api/v1/health` -> `200` `{ success: true, statusCode: 200, data: { status: "ok", version, uptimeSeconds } }`.
  - `GET /api/v1/health/ready` -> `200` `{ success: true, statusCode: 200, data: { status: "ready", version, checks: { database: { status: "up", latencyMs } } } }` or `503` when draining (`markServerShuttingDown()`) or DB unreachable.
- **Backward Compatibility:** All existing Phase 1–6 endpoints and envelopes remain unchanged and verified by integration suites.
