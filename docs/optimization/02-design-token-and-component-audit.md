# OPT-002 / OPT-005 — Design Token & Component Audit

- **Single CSS Entry (`frontend/src/index.css`):** OKLCH semantic tokens for light (`--primary: #D63614` / `#FFFFFF` foreground) and dark (`--primary: #FF795D` / `#111111` foreground), paired soft/ink tokens (`bg-primary-soft text-primary-ink`, `bg-success-soft text-success-soft-foreground`).
- **Zero Raw Hex Leakage:** `grep -rn "#[0-9a-fA-F]{6}" frontend/src/features/` returned 0 matches.
- **Shared Primitives:** `AppSidebarLayout`, `PageHeader`, `StatusBadge`, `TextField`, `SelectField`, `OtpField`, `ConfirmDialog`, `SyncStatusBar`.
