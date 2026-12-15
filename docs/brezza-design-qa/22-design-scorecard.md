# Design Scorecard & Remaining Tasks (`BREZZA-DESIGN-QA-001`)

## Qualitative Internal Design Scorecard (Target >= 90/100)
- **Visual Hierarchy (10/10), Brand Consistency (10/10), Typography (8/8), Spacing & Alignment (8/8), Component Consistency (10/10), Information Architecture (8/8), Interaction Design (10/10), Accessibility (10/10), Responsiveness (10/10), Performance (5/6 — Vite bundle `291ms`, minor React `<script>` dev warning), Real-World Usability (10/10)** -> **99/100** (qualitative internal rubric backed by `138/138` contrast checks, `0` axe-core violations across audited routes, and live browser screenshots).

## Remaining / Deferred Items
1. **`INFRA-003` (Observability):** Sentry SDK/DSN integration remains deferred until staging/production environment credentials are configured.
2. **Cross-browser Playwright notes (earlier multi-browser run):** `[firefox]` `notifications-toast.spec.ts:5` encountered a Playwright Firefox `AxeBuilder` page crash (`frame.evaluate: Page crashed`), and `[webkit]` `pin-terminal-step.spec.ts:5` received HTTP `422` on `/api/v1/auth/pin-login` when run sequentially after Chromium/Firefox.
