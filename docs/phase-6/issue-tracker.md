# Phase 6 — Issue Tracker

| ID | Area | Finding | Resolution | Status |
| :--- | :--- | :--- | :--- | :--- |
| P6-ISS-001 | Migration | `migrate dev --create-only` emitted unintended `DROP CONSTRAINT`/`DROP INDEX` for pre-existing custom SQL constraints | Cleaned unintended `DROP` lines and retained Phase 6 enums, tables, and `FORCE ROW LEVEL SECURITY` policies | Resolved |
| P6-ISS-002 | Sync Bootstrap | `Category` uses `isAvailable` and `MenuItem` uses `taxCategory` in Prisma schema | Updated `sync.service.ts` to query `isAvailable` and `taxCategory` | Resolved |
| P6-ISS-003 | UI Layout | `/settings/payments` (`Khalti`) and `/setup` (`Terminal Registration`) headings squeezed vertically on narrow cards | Added `flex-wrap` + `whitespace-nowrap` + `min-w-0 flex-1` | Resolved |
