# Owner Sidebar Navigation (`03-sidebar-navigation.md`)

Implemented in `frontend/src/app/config/navigation.ts` (`getWorkspaceNavGroups`):
- **Overview:** `Dashboard` (`/dashboard/owner`), `Multi-Outlet` (`/multi-outlet`, `/hq` redirects to `/multi-outlet`)
- **Café Operations:** `POS Terminal` (`/pos/terminal`), `Kitchen Display` (`/pos/kds`, gated by `kdsEnabled`), `Tables` (`/pos/tables`, gated by `tablesEnabled`)
- **Products & Inventory:** `Menu & Pricing` (`/menu`), `Inventory & Suppliers` (`/menu`)
- **Customers & Finance:** `Customers & Udharo` (`/customers`), `Reports & Analytics` (`/reports`)
- **Administration:** `Staff & Roles` (`/staff`), `Audit & Security` (`/audit`), `Payment Gateways` (`/settings/payments`), `Café & Branch Setup` (`/setup`), `Staff PIN Access` (`/pin-login`)
