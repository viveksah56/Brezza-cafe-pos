# 07 — Accessibility Results (WCAG 2.2 AA)

- **Automated Axe Verification:** `26/26` Light & Dark WCAG 2.2 AA scans across 13 core routes returned **0 violations** (`docs/design-audit/accessibility-results.md`).
- **Remediations Applied:**
  - Fixed `nested-interactive` (`10` nodes) on `/pos/tables` by using a semantic `<button type="button" aria-pressed>` inside each table card heading.
  - Raised `--toast-muted` opacity (`0.75` → `0.86`, `> 5.6:1` on error toasts) — `0` Axe violations in `notifications-toast.spec.ts`.
  - Added global `touch-action: manipulation`, `:focus-visible` outlines, `prefers-reduced-motion: reduce` zero-duration tokens, and `200%` text resize reflow verification (`0px` overflow).
- **Honest Scope Note:** Automated Axe and token contrast checks (`138/138`) do not replace manual VoiceOver/NVDA screen-reader audits across all 186 routes.
