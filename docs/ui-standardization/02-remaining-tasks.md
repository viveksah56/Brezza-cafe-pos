# UI-STANDARD-001 — Completed & Remaining Tasks (`01` & `02`)

## Completed in UI-STANDARD-001
1. Added canonical CSS sizing tokens (`--control-height`, `--control-height-touch`, `--control-icon-size`, `--table-header-min-height`, `--table-row-min-height`, `--table-action-size`) in `frontend/src/index.css`.
2. Created `ActionButton` (`frontend/src/components/shared/actions/action-button.tsx`) with 40px/44px min-height, 16px Lucide icon sizing, `gap-2`, and `aria-busy` pending state without modifying `components/ui/button.tsx`.
3. Created `TableActionButton` (`frontend/src/components/shared/data-table/table-action-button.tsx`) and `TableRowActions<TData>` (`frontend/src/components/shared/data-table/table-row-actions.tsx`) using Base UI `Tooltip` (`render={<Button ... />}`) and `DropdownMenu` overflow (`More actions`).
4. Standardized `TooltipProvider delay={300}` at app root (`frontend/src/app/providers/app-provider.tsx`) and `DataTable<TData>` header (`44px`) and row (`56px`) token heights.
5. Executed Playwright cross-browser audit across **Chromium (`157`) + Firefox (`38`) + WebKit (`38`) = `233 / 233` PASS** (`0` overflows, `0` axe violations).

## Remaining / External Blockers
- **External Blockers:** Hosted DNS/TLS, live Khalti/eSewa/Fonepay merchant credentials, physical 58mm/80mm thermal printer, isolated staging DB restore drill, legal/pilot sign-off.
- **Deferred Code Rollout:** Incremental migration of remaining 8 hand-rolled feature `<table>` instances to `DataTable` + `TableRowActions`, and dedicated Playwright logins for `ROL-01..09`.
