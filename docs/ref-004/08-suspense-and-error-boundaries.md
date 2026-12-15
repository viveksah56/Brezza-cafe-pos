# REF-004 — Suspense & Error Boundaries

- **Reusable `FeatureErrorBoundary` (`frontend/src/components/shared/saas/feature-error-boundary.tsx`):**
  - Wraps `react-error-boundary` `ErrorBoundary` (rendering Breeze `ErrorState` with retry) and React `Suspense` (rendering Breeze `LoadingState` skeleton).
- **POS Isolation Guarantee:** Error boundaries and Suspense fallbacks remain scoped to feature panels so background queries never unmount or clear unsynchronized local POS cart/outbox state.
