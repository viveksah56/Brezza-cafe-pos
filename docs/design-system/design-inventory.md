# ChiyaPOS (Brezza) — Design System Inventory

## Token Source & Automation
- **Single Source of Truth:** `frontend/src/index.css` (`:root` light tokens, `.dark` dark tokens, shared `:root, .dark` semantic mappings, typography, spacing, and `@utility breeze-*` helpers).
- **Automated Token Sync & Verification:** `tokens/breeze-tokens.mjs` (also exposed via `npm run tokens:sync` in `frontend/package.json`) parses `frontend/src/index.css` and generates:
  - `tokens/breeze-tokens.json` (JSON token map + WCAG contrast summary)
  - `tokens/breeze_tokens.dart` (Flutter `BreezeLightColors` / `BreezeDarkColors` constants)

## Typography & Localization
- **Font Families:** `"Figtree Variable", "Noto Sans Devanagari Variable", ui-sans-serif, system-ui, sans-serif` (`@fontsource-variable/figtree` and `@fontsource-variable/noto-sans-devanagari`).
- **Nepali Support:** `:lang(ne)` utility sets `"Noto Sans Devanagari Variable", "Figtree Variable", sans-serif` with `letter-spacing: normal`.
- **Tabular Money:** `@utility breeze-money` applies `font-variant-numeric: tabular-nums lining-nums; white-space: nowrap;`.

## Standardized UI Primitives & Layout
- `frontend/src/app/providers/theme-provider.tsx`: Enables light/dark/system switching via `next-themes` (`attribute="class"`, `defaultTheme="light"`, `enableSystem`, `storageKey="brezza-theme"`).
- `frontend/src/app/layouts/app-sidebar-layout.tsx`: Includes header dark/light theme toggle (`Switch to dark mode` / `Switch to light mode`) and accessible `bg-primary-soft text-primary-ink` avatar fallbacks.
- `frontend/src/components/ui/button.tsx`: Uses `hover:bg-primary-hover active:bg-primary-active` on `default` variant and includes `touch` (`min-h-touch min-w-touch`) and `icon-touch` (`size-11`) size variants.
- `frontend/src/components/ui/badge.tsx`: Uses `min-h-5` and `[a]:hover:bg-primary-hover`.
- `frontend/src/components/shared/saas/status-badge.tsx`: Uses paired soft/ink semantic tokens (`bg-*-soft text-*-soft-foreground`).
