# BREZZA-COLOR-AUDIT-001 — Official Brand & Semantic Color Palette

Audit Date: `2026-12-14`

## 1. Official Brand Colors (Preserved)
| Token | Hex | Role |
|---|---|---|
| `--brand-teal` | `#007A87` | Canonical Brezza Brand Teal (logo, brand graphics, large decorative accents) |
| `--brand-amber` | `#E06A3B` | Canonical Café Amber (logo, brand highlights — **never** paired with white normal text) |
| `--brand-cream` | `#FDFBF7` | Warm Cream canvas surface |

## 2. Accessible Semantic UI Tokens (`frontend/src/index.css`)
- **Light Theme (`:root`):**
  - Surface / Text: `--background: #FDFBF7`, `--card: #FFFFFF`, `--foreground: #21150F` (`16.7:1`), `--muted-foreground: #435357` (`7.9:1` on `#FDFBF7`)
  - Primary Action: `--primary: #00515B` / `--primary-foreground: #FFFFFF` (`8.98:1`), `--primary-hover: #003C44` (`12.2:1`)
  - Accent Solid: `--accent-solid: #923611` / `#FFFFFF` (`7.57:1`), `--accent: #FFF7F1` / `--accent-foreground: #87300E` (`7.9:1`)
  - Status Tokens (all `>= 7:1` AAA text):
    - Success: `#14532D` on `#F0FDF4`
    - Warning: `#713F12` on `#FFFBEB`
    - Danger / Destructive: `#991B1B` on `#FEF2F2`
    - Info: `#1E40AF` on `#EFF6FF`
    - Toast Muted (fixed): `oklch(0.99 0 0 / 0.86)` (`> 5.6:1` on error toast `#a92227`)
- **Dark Theme (`.dark`):**
  - All 69 dark-mode token combinations verified `>= 7:1` for text (`38` pairs) and `>= 3:1` for non-text (`31` pairs), with zero blind reuse of light-mode tokens.

## 3. Automated WCAG Relative Luminance Results (`contrast-results.json`)
- **Algorithm:** `ratio = (L1 + 0.05) / (L2 + 0.05)` via `frontend/scripts/check-contrast.mjs --report`.
- **Total Unique Token Pairs Audited:** `138` (`69` Light + `69` Dark: `76` text + `62` non-text).
- **WCAG 2.2 AA (`>= 4.5:1` text / `>= 3:1` non-text):** **138 / 138 PASS** (`0` failures).
- **WCAG 2.2 AAA (`>= 7:1` text / `>= 3:1` non-text):** **138 / 138 PASS** (`0` failures).
- **Important Caveat:** Passing automated token contrast checks and Axe scans does **not** by itself certify full manual WCAG AAA compliance; manual screen-reader (VoiceOver/NVDA), color-blindness visual review, and physical print/receipt legibility remain part of staging QA.
