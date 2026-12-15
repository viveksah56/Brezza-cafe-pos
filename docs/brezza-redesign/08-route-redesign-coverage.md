# Route Redesign & Asset Coverage

| Area | Key Files | Status |
|---|---|---|
| Global Theme & Tokens | `DESIGN.md`, `frontend/src/index.css` | Aligned with Brezza v1.0 |
| Brand Assets & Metadata | `frontend/index.html`, `frontend/public/manifest.webmanifest`, `frontend/public/brand/*`, `frontend/src/components/shared/brand-logo.tsx` | Official Brezza Logo Kit integrated with Light/Dark SVG pairing |
| App Shell & Shared UI | `frontend/src/app/layouts/app-sidebar-layout.tsx`, `frontend/src/components/shared/saas/stat-card.tsx`, `frontend/src/components/shared/confirm-dialog.tsx` | Semantic sidebar contrast, `StatCard` tones, `hover:bg-primary-hover` |
| Auth & PIN Terminal | `frontend/src/features/auth/components/login-form.tsx`, `auth-split-shell.tsx`, `pin-login-page.tsx`, `forgot-password-page.tsx`, `register-page.tsx` | Semantic hover/active tokens + dark-surface inverse logo |
| POS, Owner & Expenses | `frontend/src/features/pos/pages/owner-dashboard-page.tsx`, `pos-terminal-page.tsx`, `frontend/src/features/expenses/pages/expenses-page.tsx`, `frontend/src/features/setup/pages/setup-page.tsx` | Semantic hover/active tokens + soft `#DCE5E3`/`#304447` borders |
| Platform Admin | `admin-activity-page.tsx`, `plans-features-page.tsx`, `saas-billing-page.tsx`, `platform-settings-page.tsx`, `admin-users-page.tsx`, `cafe-detail-page.tsx`, `cafes-subscriptions-page.tsx`, `support-page.tsx`, dialogs | Expandable activity table, borderless version panels, wired invoices/promotions/email/announcements |
