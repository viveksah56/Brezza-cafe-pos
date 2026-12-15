# Repository Inventory

- **Git Status:** Not a `.git` repository (`fatal: not a git repository`).
- **Source Files (excluding `node_modules`, `dist`, `generated`, `build`, `.dart_tool`):**
  - Total source files (`.ts`, `.tsx`, `.dart`): **469**
  - Web Frontend (`frontend/src/**/*.ts*`): **223**
  - Backend (`backend/src/**/*.ts`): **179**
  - Flutter Mobile (`mobile/lib/**/*.dart`): **67**
- **Database & Schema:**
  - Prisma schema files (`backend/prisma/schema/*.prisma`): **26**
  - Prisma models: **98**
  - PostgreSQL tables audited: **99** (`88` business tables `>= 100` rows, `11` exempt reference/security tables)
  - Database migrations (`backend/prisma/migrations/`): **7**
- **Test Suites:**
  - Backend `.test.ts` files (`backend/tests/`): **12**
  - Frontend test/spec files (`frontend/`): **9**
- **Infrastructure:** `docker-compose.yml`, `compose.production.yml`, `backend/Dockerfile`, `frontend/Dockerfile`, `infra/nginx/default.conf`.
- **Flutter SDK on Host:** `not_installed` (`flutter` and `dart` binaries absent).
