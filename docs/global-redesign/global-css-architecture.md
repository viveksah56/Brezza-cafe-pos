# Global CSS Architecture (`frontend/src/styles/`)

Modularized the single canonical Tailwind CSS v4 entry point imported once in `frontend/src/main.tsx`:
- `frontend/src/styles/globals.css` — Canonical entry importing Tailwind v4, `@fontsource-variable/figtree`, `@fontsource-variable/noto-sans-devanagari`, and the 4 modular layers.
- `frontend/src/styles/tokens.css` — Official brand tokens, Light & Dark AAA semantic palettes, OKLCH module icon tokens, z-index layers (`--z-sticky`, `--z-overlay`, `--z-modal`, `--z-toast`), and component dimensions (`--sidebar-width: 16rem`, `--pos-primary-height: 3rem`, `--badge-min-height: 1.5rem`).
- `frontend/src/styles/typography.css` — `@layer base` touch/focus/heading-balance rules, `:lang(ne)` Devanagari fallback, fluid `clamp()` type scale, and `.money` tabular numerals.
- `frontend/src/styles/components.css` — Shared layout grids (`.app-shell`, `.stats-grid`, `.pos-layout`, `.kds-grid`), `.status-pill`, `.breeze-primary-button`, and disabled button AAA contrast.
- `frontend/src/styles/print.css` — `@media print` receipt & document rules.
- `frontend/src/index.css` — 1-line compatibility shim (`@import "./styles/globals.css";`).
