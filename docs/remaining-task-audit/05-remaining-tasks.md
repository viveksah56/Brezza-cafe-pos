# REMAINING-TASK-AUDIT-001 — Remaining Tasks (`05-remaining-tasks.md`)

| Task ID | Module | Requirement | Status | Priority | Effort | Root Cause / Notes |
|---|---|---|---|---|---|---|
| `INFRA-001` | Infrastructure | Frontend & Backend `Dockerfile`s + `docker-compose.yml` | `MISSING` | `P1` | `M` | No container definitions exist in workspace root |
| `INFRA-002` | CI/CD | Automated CI/CD pipeline (`.github/workflows/`) | `MISSING` | `P1` | `M` | No CI workflow files exist in repository |
| `OWNER-032` | Performance | `k6` load & concurrency benchmark (`5–100` VUs, 200 outlets / 50k orders/day) | `PARTIAL` | `P1` | `M` | `k6` CLI not installed on local macOS host |
| `INFRA-003` | Observability | Sentry DSN, PII scrubbing & Sentry MCP configuration | `PARTIAL` | `P1` | `S` | `sentry-instrument` skill installed; SDK & DSN deferred until staging/prod |
| `PLAT-022` | Platform Admin | Promotions & discount codes engine + UI | `MISSING` | `P2` | `M` | Future commercial scope not yet in Prisma/UI |
| `PLAT-028` | Platform Admin | Platform announcements UI | `MISSING` | `P2` | `S` | Future operations scope not yet in UI |
| `PLAT-029` | Platform Admin | Dynamic email provider configuration UI & templates | `MISSING` | `P2` | `M` | Email reports `not_configured` until SMTP/provider UI is built |
