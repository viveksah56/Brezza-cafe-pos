# REF-004 — Remaining Tasks

1. Incrementally migrate other simple administrative forms (e.g. outlet settings, profile preferences) to `useActionState` + `ActionSubmitButton` where appropriate.
2. Add Vitest + React Testing Library unit tests for `ActionSubmitButton`, `FormActionFeedback`, `useOnlineStatus`, `useDebounce`, and `FeatureErrorBoundary`.
3. Run Playwright + axe-core + Lighthouse checks across all routes (`320px`–`2560px`) in CI/staging.
