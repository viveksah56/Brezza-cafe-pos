# Test & Verification Results

| Check | Command | Result |
|---|---|---|
| Backend TypeScript typecheck | `cd backend && npm run typecheck` | Passed (exit 0) |
| Backend production build | `cd backend && npm run build` | Passed (exit 0) |
| Subscription integration suite | `cd backend && DATABASE_URL=postgres://chiyapos_runtime:chiyapos_runtime_local_pw@localhost:5432/cafe_pos_phase1_test npx tsx --test tests/integration/subscription-master.test.ts` | Passed: 3/3 tests (`rejects enabling unimplemented features and missing dependencies`, `creates, publishes, and enforces immutability on Custom Growth private plan`, `assigns Custom Growth to tenant, verifies usage quotas, and grants/revokes feature overrides`) |
| Frontend lint & production build | `cd frontend && npm run lint && npm run build` | Passed (exit 0, 3084 modules built) |
| Contrast audit | `node frontend/scripts/check-contrast.mjs` | Passed: 138/138 (69 light + 69 dark) |
| Cross-platform design tokens | `node packages/design-tokens/scripts/verify-tokens.mjs` | Passed: 44/44 tokens matched |
| Playwright Platform Admin E2E | `cd frontend && npx playwright test platform-admin-master.spec.ts` | Passed: 3/3 (43.2s) |
| Flutter analysis & tests | — | Not run on this host (Flutter/Dart SDK not installed) |
