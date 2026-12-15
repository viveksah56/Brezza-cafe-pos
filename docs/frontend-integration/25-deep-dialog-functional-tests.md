# Deep Sub-Dialog Functional Tests (`25-deep-dialog-functional-tests.md`)

- **Command:** `cd frontend && npx playwright test --project=chromium tests/e2e/deep-dialogs-and-negative.spec.ts`
- **Result:** `3 passed (12.2s)`, exit code `0`.
- **Verified Flows:**
  1. `Customer Add Profile` sub-dialog validates input, submits `POST /api/v1/customers` (`201`), persists across page reload, and loads customer detail.
  2. `Staff` and `Menu` sub-dialogs open and dismiss cleanly via `Escape`, and Menu `"86"` availability toggle (`PATCH`) persists across reload.
  3. Negative paths: Setup invalid short name preserves field value with inline validation error, and backend enforces `401`/`403` RBAC.
- **Status:** `COMPLETE_VERIFIED` for covered core sub-dialogs; `PARTIAL` for rarer secondary sub-dialog permutations.
