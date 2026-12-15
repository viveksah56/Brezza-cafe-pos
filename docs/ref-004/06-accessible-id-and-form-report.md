# REF-004 — Accessible ID & Form Report

- `SearchInput` (`frontend/src/components/shared/form/search-input.tsx`) uses `useId()` for `inputId` and `descriptionId`, linking `aria-describedby` cleanly.
- `FormActionFeedback` announces validation and API outcomes via `role="alert"` / `role="status"`.
- `ActionSubmitButton` sets `aria-busy={pending}` during submission.
- Base UI / shadcn components continue managing their own internal IDs without duplicate `useId` generation.
