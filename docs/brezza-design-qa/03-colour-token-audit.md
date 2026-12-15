# Colour Token Audit (`BREZZA-DESIGN-QA-001`)

- **Immutable Brand Tokens:** `#007A87` (`brand-teal`), `#E06A3B` (`brand-amber`), `#FDFBF7` (`brand-cream`) preserved in `DESIGN.md`, `frontend/src/index.css`, and `frontend/public/brand/*`.
- **Contrast Script (`node frontend/scripts/check-contrast.mjs`):** `138/138` passed (`Light: 69/69`, `Dark: 69/69`, `0` failures).
- **Hardcoded Color Scan (`frontend/src`):**
  - `#[0-9a-fA-F]{3,8}` in `frontend/src/features/`: `0` matches.
  - Legacy `coral` tokens in `frontend/src/index.css`: `0` matches.
  - `notification-toast.tsx` & `--toast-*`: migrated from `oklch(... 260)` navy to `#00515B` / `#003C44` and semantic status colors.
  - `receipt-print-view.tsx`: retains `bg-white text-black` intentionally for thermal receipt printing.
