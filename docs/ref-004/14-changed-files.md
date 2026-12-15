# REF-004 — Changed & Added Files

## Frontend Added
- `frontend/src/components/shared/form/action-state.ts` (`FormActionStatus`, `FormActionState`, `createInitialActionState`)
- `frontend/src/components/shared/form/action-submit-button.tsx` (`ActionSubmitButton` using `useFormStatus`)
- `frontend/src/components/shared/form/form-action-feedback.tsx` (`FormActionFeedback`)
- `frontend/src/components/shared/saas/feature-error-boundary.tsx` (`FeatureErrorBoundary`)

## Frontend Modified
- `frontend/src/hooks/use-online-status.ts` (migrated to `useSyncExternalStore`)
- `frontend/src/context/auth-store-context.ts` (migrated `useContext` to React 19 `use`)
- `frontend/src/features/setup/pages/setup-page.tsx` (migrated Café Profile to `useActionState` + `ActionSubmitButton` + `FormActionFeedback` + Zod)
- `frontend/src/features/audit/api/audit.api.ts` (added `q?: string` server-side search param)
- `frontend/src/features/audit/pages/audit-security-page.tsx` (added server-side search `q`, `useTransition`, `useDeferredValue`)

## Backend Modified (Server-Side Search)
- `backend/src/modules/audit/schema/audit.schema.ts` (added `q` query validation)
- `backend/src/modules/audit/services/audit.service.ts` (added parameterized `q` search across `action`, `entity`, `reason`, `entitySlug` using `normalizeSearchQuery`)
