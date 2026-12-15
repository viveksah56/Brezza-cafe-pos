# BREZZA-VISUAL-QA-001 — Accessibility Verification Results (WCAG 2.2 AA)

- **Automated Engine:** `@axe-core/playwright` (`wcag2a`, `wcag2aa`, `wcag21aa`, `wcag22aa`)
- **Color Contrast Script:** `frontend/scripts/check-contrast.mjs --report` (**138/138 PASS** — 69/69 Light + 69/69 Dark; AAA text `>= 7:1` & non-text `>= 3:1` evaluated separately from WCAG 2.2 AA).

## Live Chromium Axe Matrix (26/26 Light & Dark Scans = 0 Violations)
| Route | Light Theme | Dark Theme |
|---|---|---|
| `/owner` | 0 violations | 0 violations |
| `/pos/terminal` | 0 violations | 0 violations |
| `/pos/tables` | 0 violations *(fixed `nested-interactive`)* | 0 violations *(fixed `nested-interactive`)* |
| `/kds` | 0 violations | 0 violations |
| `/orders` | 0 violations | 0 violations |
| `/menu` | 0 violations | 0 violations |
| `/inventory/stock` | 0 violations | 0 violations |
| `/customers` | 0 violations | 0 violations |
| `/finance` | 0 violations | 0 violations |
| `/payments` | 0 violations | 0 violations |
| `/settings/payments` | 0 violations | 0 violations |
| `/multi-outlet` | 0 violations | 0 violations |
| `/manager/operations` | 0 violations | 0 violations |

## Additional Accessibility Checks
- **Sheet Dialog Axe Scan (`/inventory/stock` open sheet):** 0 violations, Escape closes sheet cleanly (`global-ux-optimization.spec.ts`).
- **Toast Notification Contrast & Dismiss (`notifications-toast.spec.ts`):** 0 violations (`--toast-muted` `> 5.6:1` on error toast).
- **Keyboard Navigation:** Verified `Escape` dismissal on sheets/dialogs and semantic `<button type="button" aria-pressed>` keyboard selection on `/pos/tables` cards.
- **200% Text Resize:** 0px horizontal overflow on `/owner` at `1280×720`.
- **Honest Scope Note:** Passing automated Axe and token contrast checks does not substitute for manual screen-reader (VoiceOver/NVDA) user testing across all 186 routes.
