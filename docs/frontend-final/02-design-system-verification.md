# 02 — Design System Verification (Frozen)

Canonical specification frozen in `DESIGN.md` (§1–§15) and implemented in `frontend/src/index.css`:
- **Official Brand Palette Preserved:** Primary Teal `#007A87`, Café Amber `#E06A3B`, Warm Cream `#FDFBF7` + untouched Brezza logo SVGs.
- **Component Dimensions:** Desktop buttons/inputs/selects `h-9`, icon-only desktop actions `size-9`, button icons `size-4`, nav icons `size-5`, touch controls `>= 44px`, POS primary actions `48–56px`, responsive sheets `100vw` mobile / `75vw` tablet / `50vw` desktop (`AppSheet` + all 13 feature `<SheetContent>` panels).
- **Typography:** Self-hosted `Figtree Variable` + `Noto Sans Devanagari Variable` (`@fontsource-variable/*`), fluid `clamp()` headings, `text-wrap: balance`, `tabular-nums` (`breeze-money`) on all monetary amounts.
- **Evidence:** `docs/design-audit/spacing-and-alignment.md`, `docs/design-audit/typography-audit.md`, `docs/design-audit/component-consistency.md`.
