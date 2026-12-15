# 08 — Button & Action Coverage

- **Canonical Evidence:** `docs/frontend-functional/button-action-coverage.md` and `docs/frontend-functional/action-coverage.json`.
- **Totals Audited:** `446` interactive buttons (`<Button>`, `<button>`, `<TableActionButton>`) and `38` `<form>` elements.
- **Defect Counts:** `0` empty `onClick={() => {}}` handlers, `0` `console.log`-only actions, `0` `window.alert/confirm/prompt` dialogs.
- **Disabled External Capabilities:** Explicitly badged and disabled (`<Lock />` future SaaS flags, unqualified live digital payment gateways).
