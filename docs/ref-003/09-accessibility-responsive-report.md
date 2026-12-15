# REF-003 — Accessibility & Responsive Report

- **`SearchInput` (`frontend/src/components/shared/form/search-input.tsx`):**
  - `type="search"`, explicit `aria-label`, optional `aria-describedby`, IME composition (`onCompositionStart`/`onCompositionEnd`) for Nepali Devanagari input, Escape key clear, accessible `Clear search` button, and `min-h-10` height.
- **Automated Playwright + axe-core Multi-Viewport Sweep:**
  - **Status:** `DEFERRED` — Browser-based Playwright/axe-core sweep across 320px–2560px is deferred to CI/staging browser tooling.
