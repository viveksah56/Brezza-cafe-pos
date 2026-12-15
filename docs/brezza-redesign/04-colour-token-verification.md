# Colour & Token Verification (`BREZZA-REDESIGN-001`)

- **Check Command:** `node frontend/scripts/check-contrast.mjs`
- **Result:** `138/138` passed (`0` failures, exit `0`)
  - **Light mode:** `69/69` passed (text + non-text checks, including `foreground / background 17.236:1`, `primary / background 8.728:1`, `primary-foreground / primary 9.020:1`, `primary-foreground / primary-hover 12.140:1`, `input / card`, `ring / card`).
  - **Dark mode:** `69/69` passed (`38` text + `31` non-text cases, including `success / success-background 10.539:1`, `warning / warning-background 10.652:1`, `destructive / destructive-background 9.044:1`, `info / info-background 9.062:1`, `chart-1..5 / background & card`).
- **Soft Borders:** `--border` is `#DCE5E3` (light) / `#304447` (dark) while `--input` stays `#435357` / `#84999B` for crisp 3:1+ form control boundaries.
