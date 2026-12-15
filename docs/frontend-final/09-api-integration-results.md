# 09 — API Integration Results

- **Canonical Evidence:** `docs/frontend-functional/api-integration-audit.md` and `docs/frontend-functional/api-coverage.json`.
- **Totals Verified:** `25` feature API modules, `1` centralized Axios instance (`frontend/src/lib/api/http-client.ts`), `218/218` frontend API calls matched against `269` backend Express endpoints (**0** unmatched endpoints).
- **Live Probes:** Verified `401` unauthenticated rejection, `403` cross-role block, `422` Zod validation rejection, `200` server-side pagination (`20` rows), `201` PostgreSQL write persistence, `200` PDF (`%PDF-`, `2,747` bytes) and Excel (`PK`, `4,614` bytes) binary exports.
