# REF-004 — Issue Tracker

| ID | Description | Resolution |
| :--- | :--- | :--- |
| REF4-01 | `export enum FormActionStatus` failed `erasableSyntaxOnly: true` (`TS1294`) | Replaced with `as const` object + union type in `action-state.ts` |
| REF4-02 | `audit-security-page.tsx` previously filtered 50 events client-side | Upgraded to server-side `GET /api/v1/audit/events?q=...` with `normalizeSearchQuery` |
| REF4-03 | Frontend RTL/Vitest & Playwright/axe-core test suite not configured | Deferred to CI/staging test harness setup |
