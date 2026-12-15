# ChiyaPOS Phase 7 — Database Migration & Query Report (`OPS-003`)

- **Schema & Migrations:** Managed via Prisma `7.10.1` (`prisma.config.ts`) and `_prisma_migrations`.
- **Current Table Count:** `97` tables in `public` schema (`cafe_pos_phase1_test`).
- **Runtime Role Isolation:** `chiyapos_runtime` has `rolsuper = false` and `rolbypassrls = false`. `FORCE ROW LEVEL SECURITY` is enabled on tenant-owned tables (`cafe_orders`, `order_items`, `payments`, `customers`, `ingredients`, etc.).
- **Readiness Query:** `checkDbReadiness(2000)` executes `SELECT 1` with a 2,000 ms timeout race in `backend/src/lib/dbConnect.ts`.
