# OPT — Changed Files

- `frontend/vite.config.ts`: Added `offline-vendor` manual chunk (`dexie`, `i18next`, `react-i18next`).
- `frontend/src/features/payments/pages/payment-settings-page.tsx`: Fixed gateway card title wrapping (`min-w-0 flex-1`, `flex-wrap`, `whitespace-nowrap`).
- `frontend/src/features/setup/pages/setup-page.tsx`: Fixed `Terminal Registration` header wrapping (`flex-wrap`, `whitespace-nowrap`, `max-w-full truncate`).
- `frontend/src/features/audit/components/tamper-support-panel.tsx` & `audit-security-page.tsx`: Fixed root hash label wrapping and `<TabsList>` `!h-auto` / `w-fit`.
- `frontend/src/features/hq/pages/hq-command-page.tsx`: Fixed `<TabsList>` `!h-auto` and concise tab labels.
