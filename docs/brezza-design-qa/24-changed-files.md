# Changed Files (`BREZZA-DESIGN-QA-001`)

- `frontend/src/index.css` — updated `--toast-*` tokens from obsolete navy (`oklch(0.33 0.08 260)`) to Brezza deep teal (`#00515B` / `#003C44`) and semantic status colors.
- `frontend/src/components/shared/feedback/notification-toast.tsx` — replaced navy-tinted arbitrary shadow with `shadow-lg`.
- `frontend/src/app/layouts/app-sidebar-layout.tsx` — fixed duplicate React key (`${item.to}-${item.title}`) for `/menu` sidebar entries.
- `frontend/src/features/platform-admin/pages/plans-features-page.tsx` — added `tabs-scroll` and `min-w-0` to eliminate `320×568` horizontal overflow.
- `docs/brezza-design-qa/*` — qualification reports and `task-tracker.json`.
