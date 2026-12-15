# REF-003 — Offline Search Verification

- **Offline Sync & Catalog Persistence:** `Dexie` + `/api/v1/sync` integration is verified in `backend/tests/integration/phase6-sync-crm-loyalty.test.ts` (`test:phase6`).
- **Frontend Offline Bundle:** `offline-vendor-*.js` builds cleanly at `148.17 kB` (`46.77 kB` gzip).
- **Normalization Compatibility:** `normalizeSearch` and `normalizeIdentifier` (`frontend/src/lib/search/normalize-search.ts`) are pure functions usable directly against local Dexie catalog records without network access.
- **Safety Boundary:** Cached offline prices/permissions never override authoritative backend transaction validation.
