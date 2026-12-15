# BREZZA-FRONTEND-FUNCTIONAL-001 — Button & Action Coverage

- **Raw Registry:** `docs/frontend-functional/action-coverage.json`
- **Interactive Controls Audited:** `446` `<Button>` / `<button>` / `<TableActionButton>` elements and `38` `<form>` elements across `frontend/src/`.
- **Empty / No-Op Handlers (`onClick={() => {}}`):** `0`
- **Console.log-only Handlers:** `0`
- **Native Browser Dialogs (`window.alert/confirm/prompt`):** `0` (all destructive confirmations use shared `ConfirmDialog`).
- **Disabled / Unavailable External Features:** Clearly badged and disabled (e.g., locked future SaaS plan flags in `plan-builder-wizard.tsx` with `<Lock />` badge; unqualified live digital gateways in `/settings/payments`).
- **Keyboard & Sheet Actions:** Verified `Escape` dismissal, semantic `<button>` table selection on `/pos/tables`, `F8`/`F9` POS checkout shortcuts, and responsive `50vw/75vw/100vw` sheets.
