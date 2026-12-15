# REF-004 — Accessibility & Responsive Report

- `ActionSubmitButton` sets `aria-busy={pending}` and `disabled={disabled || pending}` inside `<form action={...}>`.
- `FormActionFeedback` announces validation and API results via `role="alert"` / `role="status"` live regions.
- `audit-security-page.tsx` sets `aria-busy={isTabPending}` during `useTransition` tab changes.
- **Automated Playwright + axe-core Multi-Viewport Sweep (`320px`–`2560px`):** `DEFERRED` (no Playwright/axe-core browser runner configured in `frontend/package.json`).
