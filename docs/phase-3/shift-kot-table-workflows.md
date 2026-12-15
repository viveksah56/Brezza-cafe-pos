# Shift, KOT & Table Workflows (`SHIFT-001`, `KOT-001`, `TABLE-001`)

- **Shifts (`shift.service.ts`):** Enforces single active shift per register (`shifts_active_register_unique_idx`). Expected cash = `openingFloat + cashSales - cashRefunds + cashIn - cashOut - safeDrops`.
- **Kitchen (`kitchen.service.ts`):** Generates immutable `KitchenTicket` + `KitchenTicketLine` snapshots keyed uniquely by `(tenantId, outletId, orderId, orderRevision, station)`.
- **Tables (`table.service.ts`):** `transferTableOrder` and `mergeTables` enforce same-outlet scope and block unsafe transfers onto occupied tables.
