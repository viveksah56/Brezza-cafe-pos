# Seed Profiles & Package Scripts (`BREZZA-SEED-001`)

| Profile | Purpose | Tenants | Orders Target | Command |
|---|---|---:|---:|---|
| `e2e` | Deterministic automated test fixtures | 2 | 20 | `npm run db:seed:e2e` |
| `minimal` | Fast local development | 2 | 100 | `npm run db:seed:minimal` |
| `demo` | UI and dashboard demonstrations | 10 | 2,000 | `npm run db:seed:demo` |
| `full` | Complete functional qualification (>=100/table) | 100 | 20,000 | `npm run db:seed:full` |
| `performance` | Database and API load testing | 120 | 100,000 | `npm run db:seed:performance` |

## Verification & Maintenance Scripts (`backend/package.json`)
- `npm run db:seed:verify` — dynamically audits all 99 PostgreSQL tables against the 100-record business target and checks financial reconciliation.
- `npm run db:seed:status` — inspects all table row counts without failing on target thresholds.
- `npm run db:seed:clean -- --confirm` — deletes only seed-owned records (`slug LIKE 'brz-seed-%'`), preserving manually created data.
