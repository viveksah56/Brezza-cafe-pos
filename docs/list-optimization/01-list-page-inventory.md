# List-Page & Endpoint Inventory

| Route | Module | Strategy | Pagination | Search / Sort |
|---|---|---|---|---|
| `/admin/cafes` | `platform-admin` | Server offset | `DataTable mode="server"` + `AppPagination` | Server (`search`, `status`, `planId`, `sortBy`) |
| `/admin/support` | `platform-admin` | Server offset | `DataTable mode="server"` + `AppPagination` | Server (`search`, `status`, `sortBy`) + `meta.summary` |
| `/customers` | `customer` | Server offset | `AppPagination` + `useListQueryState` | Server (`q`, `sortBy`, Nepali digit norm) |
| `/expenses` | `expense` | Server offset | `DataTable mode="server"` + `AppPagination` | Server (`q`, `status`, `sortBy`) |
| `/audit` | `audit` | Cursor | `cursor` + `limit` | Server (`q`) |
| `/admin/activity` | `platform-admin` | Cursor | `limit` | Server (`search`, `severity`) |
| `/pos/terminal` (catalog/queue) | `order` | Keep full active operational | Preserved for offline & active queue | Client filter + barcode |
| `/pos/kds`, `/pos/tables` | `order` | Keep full active operational | Preserved (no hidden tickets/tables) | Client station/section filter |
