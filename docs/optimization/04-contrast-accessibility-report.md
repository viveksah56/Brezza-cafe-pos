# OPT-004 / OPT-015 — Contrast & Accessibility Report

- **Color Contrast:** Light primary (`#D63614` on `#FFFFFF` ~5.0:1) and dark primary (`#FF795D` on `#111111` ~7.5:1) both exceed WCAG 2.2 AA 4.5:1. Soft status badges use paired `*-soft` / `*-soft-foreground` tokens.
- **Operational Touch Targets:** Interactive POS/admin controls enforce `min-h-[44px]` / `min-h-touch`.
- **Keyboard & Dialogs:** Base UI / shadcn `Dialog`, `SelectField`, and `Tabs` provide keyboard navigation and focus management.
- **External Scope:** Automated axe-core Playwright sweep across all 28+ routes remains in `14-remaining-tasks.md`.
