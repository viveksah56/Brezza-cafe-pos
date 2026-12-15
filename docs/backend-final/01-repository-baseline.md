# 01 — Repository Baseline

- **Backend Source Fingerprint:** `263a39e0b553745430379c55036c34eb7c53855a3108e14f7fde1df91cb6d2e9`
- **Runtime Stack:** Node.js, Express `^5.3.0`, TypeScript `^7.0.2`, Prisma `^7.10.1` (`@prisma/adapter-pg`), PostgreSQL with `FORCE ROW LEVEL SECURITY` (`chiyapos_runtime`), Argon2 `^0.45.2`, Zod `^4.6.7`, Helmet `^8.3.0`, `express-rate-limit` `^8.7.5`, Socket.IO `^4.8.4`, PDFKit `^0.21.0`.
- **Verified Filesystem Counts:**
  - `28` backend modules (`backend/src/modules/`)
  - `22` Express route files (`269` HTTP endpoints — expanded from `230` baseline)
  - `98` Prisma models across `26` `.prisma` files & `8` migrations
  - `27` backend test files (`11` unit, `13` integration, `1` document export, `1` printing, `1` seeder)
  - `0` production dependency vulnerabilities (`npm audit --omit=dev`)
