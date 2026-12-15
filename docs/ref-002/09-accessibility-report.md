# REF-002 — Accessibility Report (WCAG 2.2 AA)

- **Built-in Accessibility in Shared Components:**
  - `DataTable<TData>`: `<caption className="sr-only">`, `<th scope="col">`, `aria-sort` (`ascending | descending | none`), keyboard-focusable sort buttons with `focus-visible:outline-2`, and `min-h-8`/`min-h-9` touch targets.
  - `LoadingState`: `role="status"`, `aria-live="polite"`, `aria-label`, and `.sr-only` text.
  - `ErrorState`: `role="alert"` and `min-h-10` retry button.
  - `OfflineBanner`: `role="status"` and `aria-live="polite"`.
  - `FormDialog`: `aria-busy={isSubmitting}` and disabled duplicate-submit protection.
  - `FilterBar`: explicit `aria-label` on search input (`type="search"`).
- **Automated Playwright + axe-core Sweep:**
  - **Status:** `DEFERRED` — Automated axe-core violation scan across all routes is not configured in local `package.json` and is deferred to CI/staging Playwright runner.
