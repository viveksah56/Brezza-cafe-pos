# SKILLS-MASTER-001 — Design Governance (`05-design-governance.md`)

- **Design System:** Breeze ChiyaPOS v2.0 (OKLCH semantic colors, coral brand accent, `Figtree Variable`, `Noto Sans Devanagari`, qualified light and dark themes).
- **Canonical Sizing Rules:** Documented in root [AGENTS.md](file:///Users/bibeksah/Documents/bibek-project/cafe-pos/AGENTS.md) (`40px` min controls, `44px` touch/POS buttons & table headers, `56px` min table rows, `40 × 40px` icon-only table actions with tooltips, `16px` button icons, `8px` icon-label spacing).
- **`DESIGN.md` Status:** No standalone root `DESIGN.md` currently exists in the repository (`find . -maxdepth 3 -iname "DESIGN.md"` returned none). Existing styling tokens live in `frontend/src/index.css` and shared components in `frontend/src/components/shared/`. When `DESIGN.md` is authored using `design-md` / `stitch::extract-design-md`, it must preserve the approved Breeze ChiyaPOS v2.0 palette and tokens.
