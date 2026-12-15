# BREZZA-VISUAL-QA-001 — Typography Audit

## Font Stack & Nepali Support
- **Primary UI Font:** `Figtree Variable` (`@fontsource-variable/figtree`), self-hosted with system sans fallback.
- **Nepali / Devanagari Fallback:** `Noto Sans Devanagari Variable` (`@fontsource-variable/noto-sans-devanagari`), `Kohinoor Devanagari`, `Nirmala UI` with `:lang(ne)` `letter-spacing: normal; line-height: 1.4` rules in `frontend/src/index.css`.
- **Monospace:** `ui-monospace, SFMono-Regular, Consolas, monospace` reserved for codes, identifiers, and telemetry.

## Fluid Scale & Tabular Numerals
- Fluid `clamp()` display/heading tokens verified in `frontend/src/index.css`:
  - `.type-display`: `clamp(2.25rem, 1.5rem + 3vw, 4rem)`
  - `.type-section`: `clamp(1.75rem, 1.25rem + 2vw, 3rem)`
  - `.page-heading`: `clamp(1.5rem, 1.25rem + 1vw, 2rem)` with `overflow-wrap: anywhere`
  - `.type-kpi`: `clamp(1.75rem, 1.375rem + 1.5vw, 2.5rem)` with `font-variant-numeric: tabular-nums`
  - `.type-total`: `clamp(2rem, 1.5rem + 2vw, 3rem)` with `font-variant-numeric: tabular-nums`
  - `.breeze-money` / `.money`: `font-variant-numeric: tabular-nums lining-nums; white-space: nowrap`
- **Enhancements Applied:**
  - Added global `h1, h2, h3 { text-wrap: balance; }` and `:is(h1, h2, h3, h4, section)[id] { scroll-margin-top: 5rem; }` in `frontend/src/index.css`.
  - Applied `breeze-money` (`tabular-nums`) to outlet net sales figures in `frontend/src/features/manager/pages/manager-operations-page.tsx`.
- **200% Text Resize Reflow Check:** Measured `0px` horizontal overflow on `/owner` at `1280×720` with root `font-size: 200%`.
