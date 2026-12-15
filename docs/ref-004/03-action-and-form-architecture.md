# REF-004 — Action & Form Architecture

- **Typed Action Contracts (`frontend/src/components/shared/form/action-state.ts`):**
  - `FormActionStatus` (`IDLE | SUCCESS | ERROR` as `const` + type for `erasableSyntaxOnly` compatibility).
  - `FormActionState<TData>` with `status`, `message`, `data`, `fieldErrors`.
- **Nested `useFormStatus` Button (`frontend/src/components/shared/form/action-submit-button.tsx`):**
  - Renders Breeze `Button` with `type="submit"`, `disabled={disabled || pending}`, `aria-busy={pending}`, and `pendingLabel`.
- **Accessible Feedback (`frontend/src/components/shared/form/form-action-feedback.tsx`):**
  - `role="alert"` (`aria-live="assertive"`) on error; `role="status"` (`aria-live="polite"`) on success.
- **Consumer Adoption:** `SetupPage` (`Café Profile`) validates with `cafeProfileSchema` (Zod), awaits `updateTenantProfile`, invalidates `["tenant-profile"]`, and preserves input values on error.
- **React Hook Form Preserved:** Complex multi-field forms continue using React Hook Form without competing `useActionState` state.
