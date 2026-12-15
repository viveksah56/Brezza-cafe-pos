# BREZZA-FRONTEND-FUNCTIONAL-001 — API Integration Audit

- **Raw Registry:** `docs/frontend-functional/api-coverage.json`
- **Centralized HTTP Client:** Single `axios.create` instance in `frontend/src/lib/api/http-client.ts` (JWT bearer injection, refresh token rotation, `AbortSignal` support).
- **Backend Endpoints Discovered:** **269** endpoints across **22** Express route modules (`backend/src/modules/`).
- **Frontend API Modules:** **25** feature-local API files containing **218** typed `httpClient` calls (`105` GET, `95` POST, `13` PATCH, `2` PUT, `3` DELETE).
- **Unmatched Frontend API Calls:** **0** (`218/218` matched against mounted backend Express routes).
- **Response Envelope:** Preserves standardized `{ data, status, meta }` / `{ success, data, meta }` contract with integer-paisa `BigInt` monetary precision.
