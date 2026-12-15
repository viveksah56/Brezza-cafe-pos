# API Contract & Coverage (`07-api-coverage.md`)

- **Backend Route Files:** `17` route files in `backend/src/modules/*/routes/` defining `200` route handlers across `22` backend modules.
- **Frontend API Consumers:** `127` `httpClient` call sites (`120` unique `METHOD + path` signatures) across `16` feature modules.
- **Standardized Envelope:** `ApiResponse<TData, TMeta>` (`{ data, status, meta }`) enforced across backend controllers and normalized by `httpClient` on the frontend.
- **Contract & Security Verification:** Verified via backend Phase 1–7 integration suites (`33/33` pass) and live frontend E2E (`fe-integration.spec.ts`, `deep-dialogs-and-negative.spec.ts`, `role-logins.spec.ts`).
