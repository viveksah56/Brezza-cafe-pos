# ChiyaPOS Phase 7 — Baseline Inventory (`REL-001`)

- **Repository:** `/Users/bibeksah/Documents/bibek-project/cafe-pos`
- **Git Status:** Not a `.git` repository (`git rev-parse --short HEAD` exited 128). Snapshot verified directly from workspace filesystem.
- **Database:** PostgreSQL 17 (`cafe_pos_phase1_test`), 97 tables in `public` schema, Prisma `7.10.1`, runtime role `chiyapos_runtime` (`rolsuper = false`, `rolbypassrls = false`, `FORCE ROW LEVEL SECURITY` active on tenant-scoped tables).

## Backend Inventory
- **Runtime:** Node.js, Express `^5.3.0`, TypeScript, Prisma (`@prisma/adapter-pg`), `pg`, `helmet ^8.3.0`, `cors ^2.8.6`, `express-rate-limit ^8.7.5`, `zod`, `argon2`, `jose`, `socket.io`.
- **Entrypoint:** `backend/src/server.ts` -> `backend/dist/src/server.js` (with graceful `SIGTERM`/`SIGINT` shutdown draining HTTP + Prisma).
- **Mounted `/api/v1` Routers (`backend/src/routes/routes.config.ts`):** `/health` (`/` + `/ready`), `/auth`, `/dashboard`, `/tenant`, `/outlets`, `/menu`, `/inventory`, `/reports`, `/pos`, `/devices`, `/audit`, `/admin`, `/subscription`, `/platform`, `/sync`, `/customers`, `/loyalty`, `/`, `paymentRouter`, `operationsRouter`.

## Frontend Inventory
- **Runtime:** React + Vite (`vite v8.4.1`), TypeScript, Tailwind CSS v4, shadcn/Base UI, TanStack React Query, Axios, Dexie, Lucide React.
- **Production Bundle:** `tsc -b && vite build` (built in `362ms`), `pos-terminal-page-*.js` `42.77 kB` (`10.94 kB` gzip), `react-vendor-*.js` `248.60 kB` (`78.95 kB` gzip), `offline-vendor-*.js` `148.17 kB` (`46.77 kB` gzip), `data-vendor-*.js` `102.18 kB` (`34.52 kB` gzip).

## Ops & Deployment Artifacts Added in Phase 7
- `backend/Dockerfile`, `frontend/Dockerfile`, `.dockerignore`
- `compose.production.yml`, `infra/nginx/default.conf`
- `backend/.env.production.example`, `frontend/.env.production.example`
- `.github/workflows/ci.yml`
- `infra/backup/backup-postgres.sh`, `infra/backup/restore-drill.sh`
