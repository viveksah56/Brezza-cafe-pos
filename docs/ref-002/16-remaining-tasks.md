# REF-002 — Remaining Tasks

1. Incrementally migrate the remaining 8 feature `<table>` instances (`hq-command-page.tsx`, `inventory-panels.tsx`, `menu-management-page.tsx`, `role-permissions-matrix.tsx`, `login-device-access-log.tsx`, `staff-roles-page.tsx`) to `DataTable<TData>`.
2. Adopt `queryKeys` across remaining feature pages (`pos`, `customers`, `hq`, `staff`) as those pages are touched.
3. Add Playwright + `@axe-core/playwright` + Lighthouse CI checks to verify all 10 responsive viewports (`320px`–`2560px`), 200% zoom, and WCAG 2.2 AA automated rules in a real browser.
