# Final Design Review (`BREZZA-REDESIGN-001`)

- **Palette & Contrast:** Light (`#FDFBF7` / `#00515B` / `#21150F`) and Dark (`#101C1E` / `#EAF4F3`) semantic tokens are enforced across all surfaces and verified at `138/138` contrast checks.
- **Logo System:** Official Brezza SVG/PNG/Favicon/PWA assets from `brezza-logo-kit` are installed and `BrandLogo` automatically switches between light-surface and dark-surface horizontal/vertical SVGs.
- **Interaction & Typography Hygiene:** Legacy opacity hover classes (`hover:bg-primary/90`, `hover:bg-destructive/90`) were eliminated from feature modules; semantic `hover:bg-primary-hover active:bg-primary-active` and `hover:bg-destructive-hover` are used uniformly.
- **Known Test Caveats:** In Playwright multi-browser runs, `[firefox]` `notifications-toast.spec.ts:5` encountered a Playwright Firefox `AxeBuilder` page crash (Chromium and WebKit passed), and `[webkit]` `pin-terminal-step.spec.ts:5` received `422` on `/api/v1/auth/pin-login` (Chromium and Firefox passed).
