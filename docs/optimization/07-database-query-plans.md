# OPT-010 — Database Query Plans (`EXPLAIN (ANALYZE, BUFFERS)`)

Executed against `cafe_pos_phase1_test` under restricted `chiyapos_runtime` with `SET LOCAL app.tenant_id`:
1. **`cafe_orders` (`ORDER BY created_at DESC LIMIT 20`):**
   - Plan: `Index Scan Backward using cafe_orders_tenant_id_created_at_idx on cafe_orders`
   - Planning Time: `2.110 ms` | Execution Time: `0.062 ms` | Buffers: `shared hit=1`
2. **`menu_items` (`WHERE tenant_id = ... AND is_available = true`):**
   - Plan: `Index Scan using menu_items_tenant_id_item_id_key on menu_items`
   - Planning Time: `1.044 ms` | Execution Time: `0.027 ms` | Buffers: `shared hit=1`
