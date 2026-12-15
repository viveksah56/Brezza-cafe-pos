# Shared Design Token & API Contracts (`BREZZA-FULLSTACK-MASTER-001`)

- **Design Token Contract:** `packages/design-tokens/brand.json`, `colors.light.json`, `colors.dark.json`
  - **Verification:** `node packages/design-tokens/scripts/verify-tokens.mjs` → **44/44 tokens matched** across JSON contract, `frontend/src/index.css`, and `mobile/lib/design_system/tokens/app_colors.dart`.
- **OpenAPI Contract:** `packages/api-contracts/openapi.yaml` (OpenAPI 3.1.0, `/api/v1/*`, `{ data, status, meta }` envelope, integer paisa monetary fields).
