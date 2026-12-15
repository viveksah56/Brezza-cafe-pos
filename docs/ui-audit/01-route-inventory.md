# UI-AUDIT-001 — Route Inventory

Discovered **35** registered routes in `frontend/src/app/router/route-config.tsx` (plus `*` catch-all redirect to `/`):
- **Public (`3`):** `/` (`PUB-01`), `/pin-login` (`PUB-02`), `/access-unavailable` (`PUB-03`)
- **Platform Admin (`10`):** `/admin` (`ADM-01`), `/admin/cafes` (`ADM-02`), `/admin/cafes/:slug` (`ADM-03`), `/admin/plans` (`ADM-04`), `/admin/billing` (`ADM-05`), `/admin/devices` (`ADM-06`), `/admin/support` (`ADM-07`), `/admin/activity` (`ADM-08`), `/admin/users` (`ADM-09`), `/admin/settings` (`ADM-10`)
- **Owner & Café Workspace (`13`):** `/dashboard/owner` (`OWN-01`), `/owner` (`OWN-02`), `/pos/terminal` (`OWN-03`), `/pos/kds` (`OWN-04`), `/pos/tables` (`OWN-05`), `/menu` (`OWN-06`), `/settings/payments` (`OWN-07`), `/reports` (`OWN-08`), `/setup` (`OWN-09`), `/staff` (`OWN-10`), `/audit` (`OWN-11`), `/hq` (`OWN-12`), `/customers` (`OWN-13`)
- **Role Dashboard Aliases (`9`):** `/dashboard/administration` (`ROL-01`), `/dashboard/manager` (`ROL-02`), `/dashboard/cashier` (`ROL-03`), `/dashboard/barista` (`ROL-04`), `/dashboard/waiter` (`ROL-05`), `/dashboard/staff` (`ROL-06`), `/dashboard/accounting` (`ROL-07`), `/dashboard/inventory` (`ROL-08`), `/manager` (`ROL-09`)

Full machine-readable inventory: `docs/ui-audit/route-inventory.json`.
