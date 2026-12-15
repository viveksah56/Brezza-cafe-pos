# ChiyaPOS Phase 7 — Offline Sync & Printer Qualification (`QA-005`, `QA-006`)

- **Offline Sync Queue (`Dexie` + `/api/v1/sync`):**
  - Offline sync state, conflict resolution, device lease tokens, and receipt deduplication are verified in `backend/tests/integration/phase6-sync-crm-loyalty.test.ts` (`test:phase6`).
  - Frontend offline bundle chunk (`offline-vendor-*.js`) builds cleanly at `148.17 kB` (`46.77 kB` gzip).
- **Thermal Receipt Printing (58mm / 80mm ESC/POS):**
  - Print job queueing (`print_jobs` table) and receipt rendering are implemented.
  - **Hardware Qualification Status:** `BLOCKED` — Physical 58mm/80mm thermal printer hardware and USB/LAN ESC/POS spooler verification cannot be executed in this headless local environment and must be signed off during on-site pilot commissioning.
