-- Phase 17 Production Performance Optimization: Additive Multi-Tenant Composite Indexes
-- Eliminates sequential scans and top-N heapsorts on high-volume tenant-scoped tables.
-- Safe, non-destructive, idempotent (IF NOT EXISTS).
-- Rollback: DROP INDEX IF EXISTS payments_tenant_id_created_at_idx, payments_tenant_id_settled_at_idx, stock_movements_tenant_id_posted_at_idx, kitchen_tickets_tenant_id_outlet_id_status_created_at_idx;

CREATE INDEX IF NOT EXISTS "payments_tenant_id_created_at_idx"
  ON "public"."payments" ("tenant_id", "created_at");

CREATE INDEX IF NOT EXISTS "payments_tenant_id_settled_at_idx"
  ON "public"."payments" ("tenant_id", "settled_at");

CREATE INDEX IF NOT EXISTS "stock_movements_tenant_id_posted_at_idx"
  ON "public"."stock_movements" ("tenant_id", "posted_at");

CREATE INDEX IF NOT EXISTS "kitchen_tickets_tenant_id_outlet_id_status_created_at_idx"
  ON "public"."kitchen_tickets" ("tenant_id", "outlet_id", "status", "created_at");
