# REF-003 — Database Search Query Plans

Executed against `cafe_pos_phase1_test` (PostgreSQL 17):

1. **`menu_items` tenant-scoped search (`name_en`, `name_ne`, `sku`):**
   - Plan: `Index Scan using menu_items_tenant_id_category_id_is_active_is_available_idx on menu_items`
   - `Index Cond: (tenant_id = (InitPlan 1).col1)`
   - `Buffers: shared hit=3 dirtied=1`
   - **Execution Time:** `0.586 ms` (Planning Time: `1.124 ms`).
2. **`customers` tenant-scoped search (`name`, `phone`):**
   - `Buffers: shared hit=1 dirtied=1`
   - **Execution Time:** `0.053 ms` (Planning Time: `0.908 ms`).
3. **`pg_trgm` Extension Check:** Not installed (`0` rows in `pg_extension`). Existing composite tenant-scoped B-tree indexes (`menu_items_tenant_id_sku_key`, `menu_items_tenant_id_category_id_is_active_is_available_idx`) satisfy current scale cleanly; `pg_trgm` GIN indexes can be added via migration if tenant catalogs exceed 10,000+ SKUs.
