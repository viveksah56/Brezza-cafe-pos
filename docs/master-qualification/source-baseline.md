# BREZZA-FINAL-VERIFY-001 — Reproducible Source Baseline

Verification Date: `2026-12-14`

- **Workspace Path:** `/Users/bibeksah/Documents/bibek-project/brezza-cafe-pos`
- **Git Status:** `NOT_A_GIT_REPO` (`.gitignore` present and verified to exclude `.env*`, `node_modules`, `dist`, `generated`, database dumps, and binary artifacts).
- **First-Party Source File Count:** `1,298` files (excluding `node_modules`, `dist`, `build`, `generated`, `.env*`, `*.bak`, `*.dump`, `*.enc`, `*.sql.gz`, images, and Playwright artifacts).
- **Reproducible Master SHA-256 Digest:** `121241bf62ce194f69da7ed54959c3bb6cb437d808c168bd2d4fca3e0427c4d2`
- **Local Tooling State:**
  - Node.js: `v26.12.1`
  - PostgreSQL: `18.6` (local, `FORCE ROW LEVEL SECURITY` active on `chiyapos_runtime`)
  - Docker CLI: `NOT_INSTALLED` (container builds & runtime execution classified as `NOT_VERIFIED` locally — must be executed on target Linux staging/CI host).

## Local Git Initialization Procedure (When Authorized)
```bash
cd /Users/bibeksah/Documents/bibek-project/brezza-cafe-pos
git init -b main
git status --ignored   # Confirm .env*, backups, node_modules, dist are excluded
git add .
git commit -m "chore: baseline Brezza staging candidate (SHA-256 121241bf)"
# Do not add or push to any external remote without explicit authorization
```
