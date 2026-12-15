# Regression Test Results (BREZZA-REMEDIATION-001)

| Check / Suite | Result | Notes |
|---|---|---|
| `cd backend && npm run typecheck && npm run build` | **Passed** | Exit 0 |
| `cd frontend && npm run lint && npm run build` | **Passed** | Exit 0 |
| `node frontend/scripts/check-contrast.mjs` | **Passed** | 138/138 (69 light + 69 dark) |
| `node packages/design-tokens/scripts/verify-tokens.mjs` | **Passed** | 44/44 tokens matched |
| `cd backend && npm run test:phase1` | **Passed** | 4/4 (1.28s) |
| `phase7-production-readiness.test.ts` | **Passed** | 8/8 |
| `subscription-master.test.ts` | **Passed** | 3/3 |
| `list-optimization.test.ts` | **Passed** | 2/2 |
| `cd frontend && npx playwright test platform-admin-master.spec.ts` | **Passed** | 3/3 (0 axe violations) |
| `flutter analyze` / `flutter test` | **Not Executed** | `EXT-001`: Flutter/Dart SDK not installed on host |
| `docker compose -f compose.production.yml config` | **Not Executed** | `docker` CLI not installed on host |
