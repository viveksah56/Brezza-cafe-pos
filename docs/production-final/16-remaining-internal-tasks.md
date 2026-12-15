# 16 — Remaining Internal Tasks (Non-Blocking for Local)

- **Open P0 / P1 / P2 Internal Defects:** `0`.
- **Recommended Pre-Production Engineering Refinements:**
  1. Pin GitHub Actions (`actions/checkout`, etc.) to full commit SHAs before enabling automated workflows.
  2. Add Playwright `storageState` auth fixtures and run cross-browser (Firefox/WebKit) CI against `vite preview`.
  3. Plan reviewed expand-contract migration transitioning financial child FKs (`payments`, `refunds`, `cafe_orders`) from `ON DELETE CASCADE` to `ON DELETE RESTRICT`.
  4. Close shared `pg.Pool` in integration test teardown hooks so `--test-force-exit` is not required.
