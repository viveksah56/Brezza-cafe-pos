# ChiyaPOS (Brezza) — Contrast Verification Report

## Automated Check Command
```bash
node tokens/breeze-tokens.mjs
```

## Result
- **Total Required Color Pairs Checked:** 80 (40 Light + 40 Dark)
- **Passed (WCAG AA >= 4.5:1):** 80 / 80
- **Failed:** 0
- **Generated Artifacts:**
  - `tokens/breeze-tokens.json`
  - `tokens/breeze_tokens.dart`

## Component-Level Contrast Fixes Applied
Low-contrast `text-primary`, `text-secondary`, `text-tertiary`, and `text-success` usages on light/muted backgrounds were migrated to accessible `*-ink` tokens (`text-primary-ink`, `text-secondary-ink`, `text-tertiary-ink`, `text-success-ink`) across:
- `frontend/src/app/layouts/app-sidebar-layout.tsx`
- `frontend/src/components/ui/empty.tsx`
- `frontend/src/components/ui/item.tsx`
- `frontend/src/features/auth/pages/login-page.tsx`
- `frontend/src/features/setup/pages/setup-page.tsx`
- `frontend/src/features/pos/pages/owner-dashboard-page.tsx`
- `frontend/src/features/pos/pages/pos-terminal-page.tsx`
- `frontend/src/features/pos/pages/kds-page.tsx`
- `frontend/src/features/pos/components/order-history-drawer.tsx`
- `frontend/src/features/pos/components/shift-reconciliation-dialog.tsx`
- `frontend/src/features/payments/components/checkout-payment-dialog.tsx`
- `frontend/src/features/payments/pages/payment-settings-page.tsx`
- `frontend/src/features/reports/pages/reports-page.tsx`
- `frontend/src/features/platform-admin/components/subscription-sheet.tsx`
- `frontend/src/features/platform-admin/pages/plans-features-page.tsx`
- `frontend/src/features/platform-admin/pages/cafe-detail-page.tsx`
