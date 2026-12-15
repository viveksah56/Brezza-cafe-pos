# FINAL-WORKFLOW-001 — Repository Inventory (`01-repository-inventory.md`)

Measured directly from `/Users/bibeksah/Documents/bibek-project/cafe-pos` (excluding `node_modules`, `dist`, `build`, `coverage`, `generated`):

| Metric | Observed Count |
|---|---:|
| Git status | Not a Git repository (`git rev-parse --show-toplevel` exited `128`) |
| Frontend source files (`.ts` / `.tsx`) | `212` |
| Backend source files (`.ts`) | `162` |
| Frontend routes (`path=` in `route-config.tsx`) | `43` |
| Backend route handlers (`backend/src/modules/*/routes/`) | `195` |
| Prisma models (`backend/prisma/schema/*.prisma`) | `98` |
| Prisma migrations (`backend/prisma/migrations/`) | `7` |
| Frontend feature modules (`frontend/src/features/`) | `18` |
| Backend modules (`backend/src/modules/`) | `24` |
| Shared frontend components (`frontend/src/components/shared/`) | `33` |
| Backend test files (`backend/tests/`) | `9` |
| Frontend Playwright spec files (`frontend/tests/`) | `9` |
| Documentation Markdown files (`docs/`) | `240` (prior to this folder) |
| `TODO` / `FIXME` occurrences | `0` |
| `npm audit --omit=dev` vulnerabilities (BE / FE) | `0` / `0` |
