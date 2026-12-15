# BREZZA-VISUAL-QA-001 — Visual Regression Results

- **Audit Date:** 2026-12-14
- **Routes Audited:** 186 unique routes in `frontend/src/app/router/route-config.tsx` (100% static & route-manifest coverage; 14 live Chromium routes with 26 light/dark WCAG 2.2 AA scans + 17 deterministic baseline screenshots)
- **Raw Evidence:** `docs/design-audit/evidence/visual-qa-run.json`
- **Playwright Spec:** `frontend/tests/e2e/visual-qa-audit.spec.ts`

## Deterministic Screenshot Baselines (`docs/design-audit/evidence/after/`)
Captured with `reducedMotion: "reduce"` and stabilized layout settle waits:
1. `after/landing-desktop-light.png` (1440×900)
2. `after/owner-desktop-light.png` & `after/owner-desktop-dark.png`
3. `after/pos-terminal-desktop-light.png` & `after/pos-terminal-desktop-dark.png`
4. `after/pos-tables-desktop-light.png` & `after/pos-tables-desktop-dark.png`
5. `after/kds-desktop-light.png` & `after/kds-desktop-dark.png`
6. `after/payments-desktop-light.png` & `after/payments-desktop-dark.png`
7. `after/settings-payments-desktop-light.png` & `after/settings-payments-desktop-dark.png`
8. `after/manager-operations-desktop-light.png` & `after/manager-operations-desktop-dark.png`
9. `after/pos-terminal-mobile-light.png` (390×844)
10. `after/payments-mobile-light.png` (390×844)

## Executed Suites
| Suite | Browser | Result |
|---|---|---|
| `tests/e2e/visual-qa-audit.spec.ts` | Chromium | **1/1 PASS** (`34.8s`) |
| `tests/e2e/global-ux-optimization.spec.ts` | Chromium | **2/2 PASS** |
| `tests/e2e/notifications-toast.spec.ts` | Chromium | **2/2 PASS** |
| `frontend/scripts/check-contrast.mjs --report` | Node CLI | **138/138 PASS** (`0` failures) |
| `cd frontend && npm run build` (`tsc -b && vite build`) | Node CLI | **PASS** (`3,155` modules) |

## Remaining Limitations
- Live Playwright runs were verified in Chromium; Firefox and WebKit hit intermittent Vite dev-server dynamic-import race errors (`error loading dynamically imported module`) when running against HMR dev mode rather than a static `vite preview` build. Running cross-browser suites against `vite preview` in CI is recommended.
- Full 186-route per-route pixel-diff matrix across all 14 viewports (2,604 combinations) is sampled via 14-viewport responsive verification + 13 core operational routes in light/dark mode + 186-route static/coverage manifest.
