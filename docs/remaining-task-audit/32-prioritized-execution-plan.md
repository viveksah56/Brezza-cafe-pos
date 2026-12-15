# REMAINING-TASK-AUDIT-001 — Prioritized Execution Plan (`32-prioritized-execution-plan.md`)

- **Next Phase 1 — Infrastructure & CI/CD (`INFRA-001`, `INFRA-002`):** Add `Dockerfile` (frontend + backend), `docker-compose.yml` (PostgreSQL + API + Nginx), and `.github/workflows/ci.yml` running backend `33/33` tests + frontend lint/build + `check-contrast.mjs` (`138/138`).
- **Next Phase 2 — Load, Observability & Backup Drill (`OWNER-032`, `INFRA-003`):** Install `k6` and run smoke/normal/peak/recovery load tests (`5–100` VUs), wire Sentry DSN with PII scrubbing, and execute a privileged-role staging DB backup/restore drill.
- **Next Phase 3 — Commercial Platform Admin Enhancements (`PLAT-022`, `PLAT-028`, `PLAT-029`):** Implement Promotions & discount codes, Platform Announcements UI, and Dynamic Email Provider UI & templates.
- **Next Phase 4 — Pilot & Commercial Release:** Close external blockers (hosting/DNS/TLS, live merchant credentials, 58mm/80mm printer verification, legal/pilot sign-off).
