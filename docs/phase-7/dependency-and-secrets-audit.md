# ChiyaPOS Phase 7 — Dependency & Secrets Audit (`SEC-008`, `SEC-009`)

## Dependency Vulnerability Audit (`npm audit --omit=dev --audit-level=moderate`)
- **Backend (`backend/`):** `found 0 vulnerabilities` (command exited 0).
- **Frontend (`frontend/`):** `found 0 vulnerabilities` (command exited 0).

## Source Secret Scan
- Command: `grep -rnE "BEGIN (RSA|OPENSSH|EC) PRIVATE KEY|AKIA[0-9A-Z]{16}|sk_live_" backend/src frontend/src`
- Result: `NO_SECRETS_FOUND`.
- `.dockerignore` excludes `.env`, `.env.*`, `.git`, `node_modules`, `dist`, and `docs/phase-*` while allowing `.env.example` and `.env.production.example`.
