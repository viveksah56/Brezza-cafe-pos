# 14 — Remaining Internal Tasks & External Blockers

## Internal Code Defects
- **Open P0 / P1 / P2 Internal Backend Defects:** **0**
- **Minor Test-Runner Note:** Integration tests hold an open `pg.Pool` handle after assertions unless closed in an `after()` hook or run with `--test-force-exit`.

## External Blockers
1. **Hosted Staging & Production Infrastructure (`EXT-01`–`EXT-03`):** Managed PostgreSQL, Redis (if required), TLS, Nginx, off-host encrypted backups, and PITR restore drill require provisioned cloud infrastructure.
2. **Sustained 15-min & 60-min Load/Endurance Tests (`EXT-07`):** Require `k6` and a hosted staging environment (`k6` and `docker` are not installed on this macOS host).
3. **Live Payment Gateway UAT & Production Credentials (`EXT-04`–`EXT-06`):** Fonepay, eSewa, Khalti, and NEPALPAY QR require official merchant UAT contracts, reachable sandbox hosts, and live merchant credentials.
4. **Hosted Observability (`EXT-09`):** Live Sentry DSN ingestion and alert delivery require hosted environment configuration.
