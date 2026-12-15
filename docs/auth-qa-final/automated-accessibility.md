# Automated Accessibility Results (WCAG 2.2 AA — Axe)

- **Static Preview Cross-Browser Axe (`auth-cross-browser.spec.ts`):** Landing (`/`) and Login (`/login`) returned **0 violations** across **Chromium, Firefox, and WebKit**.
- **Core Operational Routes Light & Dark Axe (`visual-qa-audit.spec.ts`):** **26/26 scans** across 13 core routes returned **0 violations**.
- **Token Contrast Audit (`check-contrast.mjs`):** **138/138 PASS**.
- **Honest Coverage Count:** `15 / 186` distinct routes verified with live automated Axe scans (`0` violations); remaining routes require full-matrix CI sweep.
