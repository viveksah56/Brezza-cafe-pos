# Test & Performance Results

| Check | Command | Result |
|---|---|---|
| Backend TypeScript typecheck & build | `cd backend && npm run typecheck && npm run build` | Passed (exit 0) |
| List optimization integration suite | `cd backend && DATABASE_URL=postgres://chiyapos_runtime:chiyapos_runtime_local_pw@localhost:5432/cafe_pos_phase1_test npx tsx --test tests/integration/list-optimization.test.ts` | Passed: 2/2 tests (350ms total; `/customers` 5–22ms, `/admin/cafes` 19ms, `/admin/support` 12ms) |
| Frontend lint & production build | `cd frontend && npm run lint && npm run build` | Passed (exit 0) |
| Contrast audit | `node frontend/scripts/check-contrast.mjs` | Passed: 138/138 (69 light + 69 dark) |
| Cross-platform design tokens | `node packages/design-tokens/scripts/verify-tokens.mjs` | Passed: 44/44 tokens matched |
| Flutter analysis & tests | — | Not run locally (Flutter/Dart SDK not installed) |
