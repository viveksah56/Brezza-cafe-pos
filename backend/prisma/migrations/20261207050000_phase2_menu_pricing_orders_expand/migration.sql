-- Phase 2: MENU-001, FIN-001, POS-001/002/005
-- Expand schema for catalog, variants, modifiers, outlet pricing, quotes,
-- integer paisa monetary fields, order items/modifiers, atomic sequences,
-- idempotency records, composite tenant-aware FKs, backfill, and FORCE RLS.

-- 1. New Enums
CREATE TYPE "public"."TaxCategory" AS ENUM ('taxable', 'exempt');
CREATE TYPE "public"."TaxMode" AS ENUM ('exclusive', 'inclusive');
CREATE TYPE "public"."OrderLifecycleStatus" AS ENUM ('draft', 'held', 'confirmed', 'completed', 'cancelled', 'voided');
CREATE TYPE "public"."FulfillmentStatus" AS ENUM ('queued', 'preparing', 'ready', 'served');
CREATE TYPE "public"."OrderPaymentStatus" AS ENUM ('unpaid', 'paid', 'refunded');

-- 2. Catalog & Menu Tables
CREATE TABLE "public"."categories" (
  "category_id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "tenant_id" UUID NOT NULL,
  "slug" TEXT NOT NULL,
  "code" TEXT NOT NULL,
  "name_en" TEXT NOT NULL,
  "name_ne" TEXT,
  "sort_order" INTEGER NOT NULL DEFAULT 0,
  "is_available" BOOLEAN NOT NULL DEFAULT true,
  "deleted_at" TIMESTAMPTZ(6),
  "version" BIGINT NOT NULL DEFAULT 1,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "categories_pkey" PRIMARY KEY ("category_id"),
  CONSTRAINT "categories_tenant_id_slug_key" UNIQUE ("tenant_id", "slug"),
  CONSTRAINT "categories_tenant_id_code_key" UNIQUE ("tenant_id", "code"),
  CONSTRAINT "categories_tenant_id_category_id_key" UNIQUE ("tenant_id", "category_id"),
  CONSTRAINT "categories_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("tenantId") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "categories_tenant_id_is_available_sort_order_idx" ON "public"."categories"("tenant_id", "is_available", "sort_order");

CREATE TABLE "public"."menu_items" (
  "item_id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "tenant_id" UUID NOT NULL,
  "category_id" UUID NOT NULL,
  "slug" TEXT NOT NULL,
  "sku" TEXT NOT NULL,
  "name_en" TEXT NOT NULL,
  "name_ne" TEXT,
  "description" TEXT,
  "base_price_paisa" BIGINT NOT NULL,
  "currency" TEXT NOT NULL DEFAULT 'NPR',
  "tax_category" "public"."TaxCategory" NOT NULL DEFAULT 'taxable',
  "is_active" BOOLEAN NOT NULL DEFAULT true,
  "is_available" BOOLEAN NOT NULL DEFAULT true,
  "image_url" TEXT,
  "deleted_at" TIMESTAMPTZ(6),
  "version" BIGINT NOT NULL DEFAULT 1,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "menu_items_pkey" PRIMARY KEY ("item_id"),
  CONSTRAINT "menu_items_base_price_nonneg" CHECK ("base_price_paisa" >= 0),
  CONSTRAINT "menu_items_currency_npr" CHECK ("currency" = 'NPR'),
  CONSTRAINT "menu_items_tenant_id_slug_key" UNIQUE ("tenant_id", "slug"),
  CONSTRAINT "menu_items_tenant_id_sku_key" UNIQUE ("tenant_id", "sku"),
  CONSTRAINT "menu_items_tenant_id_item_id_key" UNIQUE ("tenant_id", "item_id"),
  CONSTRAINT "menu_items_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("tenantId") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "menu_items_tenant_category_fk" FOREIGN KEY ("tenant_id", "category_id") REFERENCES "public"."categories"("tenant_id", "category_id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE INDEX "menu_items_tenant_id_category_id_is_active_is_available_idx" ON "public"."menu_items"("tenant_id", "category_id", "is_active", "is_available");

CREATE TABLE "public"."item_variants" (
  "variant_id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "tenant_id" UUID NOT NULL,
  "item_id" UUID NOT NULL,
  "code" TEXT NOT NULL,
  "name_en" TEXT NOT NULL,
  "name_ne" TEXT,
  "price_adjustment_paisa" BIGINT NOT NULL DEFAULT 0,
  "explicit_price_paisa" BIGINT,
  "is_available" BOOLEAN NOT NULL DEFAULT true,
  "sort_order" INTEGER NOT NULL DEFAULT 0,
  "deleted_at" TIMESTAMPTZ(6),
  "version" BIGINT NOT NULL DEFAULT 1,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "item_variants_pkey" PRIMARY KEY ("variant_id"),
  CONSTRAINT "item_variants_explicit_price_nonneg" CHECK ("explicit_price_paisa" IS NULL OR "explicit_price_paisa" >= 0),
  CONSTRAINT "item_variants_tenant_id_item_id_code_key" UNIQUE ("tenant_id", "item_id", "code"),
  CONSTRAINT "item_variants_tenant_id_variant_id_key" UNIQUE ("tenant_id", "variant_id"),
  CONSTRAINT "item_variants_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("tenantId") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "item_variants_tenant_item_fk" FOREIGN KEY ("tenant_id", "item_id") REFERENCES "public"."menu_items"("tenant_id", "item_id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "item_variants_tenant_id_item_id_is_available_idx" ON "public"."item_variants"("tenant_id", "item_id", "is_available");

CREATE TABLE "public"."item_outlet_overrides" (
  "override_id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "tenant_id" UUID NOT NULL,
  "outlet_id" UUID NOT NULL,
  "item_id" UUID NOT NULL,
  "variant_id" UUID,
  "price_override_paisa" BIGINT,
  "is_available" BOOLEAN NOT NULL DEFAULT true,
  "version" BIGINT NOT NULL DEFAULT 1,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "item_outlet_overrides_pkey" PRIMARY KEY ("override_id"),
  CONSTRAINT "item_outlet_overrides_price_nonneg" CHECK ("price_override_paisa" IS NULL OR "price_override_paisa" >= 0),
  CONSTRAINT "item_outlet_overrides_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("tenantId") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "item_outlet_overrides_tenant_outlet_fk" FOREIGN KEY ("tenant_id", "outlet_id") REFERENCES "public"."outlets"("tenant_id", "outletId") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "item_outlet_overrides_tenant_item_fk" FOREIGN KEY ("tenant_id", "item_id") REFERENCES "public"."menu_items"("tenant_id", "item_id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "item_outlet_overrides_tenant_variant_fk" FOREIGN KEY ("tenant_id", "variant_id") REFERENCES "public"."item_variants"("tenant_id", "variant_id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "item_outlet_overrides_tenant_id_outlet_id_item_id_idx" ON "public"."item_outlet_overrides"("tenant_id", "outlet_id", "item_id");
CREATE UNIQUE INDEX "item_outlet_overrides_item_unique_idx" ON "public"."item_outlet_overrides"("tenant_id", "outlet_id", "item_id") WHERE "variant_id" IS NULL;
CREATE UNIQUE INDEX "item_outlet_overrides_variant_unique_idx" ON "public"."item_outlet_overrides"("tenant_id", "outlet_id", "item_id", "variant_id") WHERE "variant_id" IS NOT NULL;

CREATE TABLE "public"."modifier_groups" (
  "group_id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "tenant_id" UUID NOT NULL,
  "slug" TEXT NOT NULL,
  "title_en" TEXT NOT NULL,
  "title_ne" TEXT,
  "min_selections" INTEGER NOT NULL DEFAULT 0,
  "max_selections" INTEGER NOT NULL DEFAULT 1,
  "is_required" BOOLEAN NOT NULL DEFAULT false,
  "deleted_at" TIMESTAMPTZ(6),
  "version" BIGINT NOT NULL DEFAULT 1,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "modifier_groups_pkey" PRIMARY KEY ("group_id"),
  CONSTRAINT "modifier_groups_bounds_check" CHECK ("min_selections" >= 0 AND "max_selections" >= "min_selections"),
  CONSTRAINT "modifier_groups_tenant_id_slug_key" UNIQUE ("tenant_id", "slug"),
  CONSTRAINT "modifier_groups_tenant_id_group_id_key" UNIQUE ("tenant_id", "group_id"),
  CONSTRAINT "modifier_groups_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("tenantId") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE "public"."modifiers" (
  "modifier_id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "tenant_id" UUID NOT NULL,
  "group_id" UUID NOT NULL,
  "code" TEXT NOT NULL,
  "title_en" TEXT NOT NULL,
  "title_ne" TEXT,
  "price_delta_paisa" BIGINT NOT NULL DEFAULT 0,
  "is_available" BOOLEAN NOT NULL DEFAULT true,
  "sort_order" INTEGER NOT NULL DEFAULT 0,
  "deleted_at" TIMESTAMPTZ(6),
  "version" BIGINT NOT NULL DEFAULT 1,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "modifiers_pkey" PRIMARY KEY ("modifier_id"),
  CONSTRAINT "modifiers_price_delta_nonneg" CHECK ("price_delta_paisa" >= 0),
  CONSTRAINT "modifiers_tenant_id_group_id_code_key" UNIQUE ("tenant_id", "group_id", "code"),
  CONSTRAINT "modifiers_tenant_id_modifier_id_key" UNIQUE ("tenant_id", "modifier_id"),
  CONSTRAINT "modifiers_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("tenantId") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "modifiers_tenant_group_fk" FOREIGN KEY ("tenant_id", "group_id") REFERENCES "public"."modifier_groups"("tenant_id", "group_id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "modifiers_tenant_id_group_id_is_available_idx" ON "public"."modifiers"("tenant_id", "group_id", "is_available");

CREATE TABLE "public"."item_modifier_groups" (
  "tenant_id" UUID NOT NULL,
  "item_id" UUID NOT NULL,
  "group_id" UUID NOT NULL,
  "display_order" INTEGER NOT NULL DEFAULT 0,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "item_modifier_groups_pkey" PRIMARY KEY ("item_id", "group_id"),
  CONSTRAINT "item_modifier_groups_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("tenantId") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "item_modifier_groups_tenant_item_fk" FOREIGN KEY ("tenant_id", "item_id") REFERENCES "public"."menu_items"("tenant_id", "item_id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "item_modifier_groups_tenant_group_fk" FOREIGN KEY ("tenant_id", "group_id") REFERENCES "public"."modifier_groups"("tenant_id", "group_id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "item_modifier_groups_tenant_id_item_id_display_order_idx" ON "public"."item_modifier_groups"("tenant_id", "item_id", "display_order");

-- 3. Pricing Config & Quotes
CREATE TABLE "public"."outlet_pricing_configs" (
  "config_id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "tenant_id" UUID NOT NULL,
  "outlet_id" UUID NOT NULL,
  "tax_mode" "public"."TaxMode" NOT NULL DEFAULT 'exclusive',
  "vat_bp" INTEGER NOT NULL DEFAULT 1300,
  "service_charge_bp" INTEGER NOT NULL DEFAULT 0,
  "service_charge_taxable" BOOLEAN NOT NULL DEFAULT true,
  "rounding_unit_paisa" INTEGER NOT NULL DEFAULT 1,
  "effective_version" BIGINT NOT NULL DEFAULT 1,
  "updated_by_id" UUID,
  "effective_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "outlet_pricing_configs_pkey" PRIMARY KEY ("config_id"),
  CONSTRAINT "outlet_pricing_configs_vat_bp_check" CHECK ("vat_bp" >= 0 AND "vat_bp" <= 10000),
  CONSTRAINT "outlet_pricing_configs_sc_bp_check" CHECK ("service_charge_bp" >= 0 AND "service_charge_bp" <= 10000),
  CONSTRAINT "outlet_pricing_configs_rounding_check" CHECK ("rounding_unit_paisa" >= 1),
  CONSTRAINT "outlet_pricing_configs_outlet_id_key" UNIQUE ("outlet_id"),
  CONSTRAINT "outlet_pricing_configs_tenant_id_outlet_id_key" UNIQUE ("tenant_id", "outlet_id"),
  CONSTRAINT "outlet_pricing_configs_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("tenantId") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "outlet_pricing_configs_tenant_outlet_fk" FOREIGN KEY ("tenant_id", "outlet_id") REFERENCES "public"."outlets"("tenant_id", "outletId") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE "public"."price_quotes" (
  "quote_id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "tenant_id" UUID NOT NULL,
  "outlet_id" UUID NOT NULL,
  "actor_id" UUID NOT NULL,
  "device_id" UUID,
  "request_hash" TEXT NOT NULL,
  "catalog_version_hash" TEXT NOT NULL,
  "pricing_snapshot" JSONB NOT NULL,
  "total_paisa" BIGINT NOT NULL,
  "expires_at" TIMESTAMPTZ(6) NOT NULL,
  "consumed_at" TIMESTAMPTZ(6),
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "price_quotes_pkey" PRIMARY KEY ("quote_id"),
  CONSTRAINT "price_quotes_total_nonneg" CHECK ("total_paisa" >= 0),
  CONSTRAINT "price_quotes_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("tenantId") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "price_quotes_tenant_outlet_fk" FOREIGN KEY ("tenant_id", "outlet_id") REFERENCES "public"."outlets"("tenant_id", "outletId") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "price_quotes_tenant_id_outlet_id_expires_at_idx" ON "public"."price_quotes"("tenant_id", "outlet_id", "expires_at");

-- 4. Expand shifts & cafe_orders with paisa and Phase 2 lifecycle fields
ALTER TABLE "public"."shifts"
  ADD COLUMN "opening_float_paisa" BIGINT NOT NULL DEFAULT 0,
  ADD COLUMN "counted_cash_paisa" BIGINT,
  ADD COLUMN "expected_cash_paisa" BIGINT;

ALTER TABLE "public"."cafe_orders"
  ADD COLUMN "client_uuid" UUID,
  ADD COLUMN "lifecycle_status" "public"."OrderLifecycleStatus" NOT NULL DEFAULT 'confirmed',
  ADD COLUMN "fulfillment_status" "public"."FulfillmentStatus" NOT NULL DEFAULT 'queued',
  ADD COLUMN "payment_status" "public"."OrderPaymentStatus" NOT NULL DEFAULT 'unpaid',
  ADD COLUMN "quote_id" UUID,
  ADD COLUMN "subtotal_paisa" BIGINT NOT NULL DEFAULT 0,
  ADD COLUMN "discount_paisa" BIGINT NOT NULL DEFAULT 0,
  ADD COLUMN "service_charge_paisa" BIGINT NOT NULL DEFAULT 0,
  ADD COLUMN "taxable_base_paisa" BIGINT NOT NULL DEFAULT 0,
  ADD COLUMN "vat_paisa" BIGINT NOT NULL DEFAULT 0,
  ADD COLUMN "rounding_paisa" BIGINT NOT NULL DEFAULT 0,
  ADD COLUMN "total_paisa" BIGINT NOT NULL DEFAULT 0,
  ADD COLUMN "tax_mode" TEXT NOT NULL DEFAULT 'exclusive',
  ADD COLUMN "vat_bp" INTEGER NOT NULL DEFAULT 1300,
  ADD COLUMN "service_charge_bp" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN "pricing_snapshot" JSONB,
  ADD COLUMN "approved_by_id" UUID,
  ADD COLUMN "cancelled_reason" TEXT,
  ADD COLUMN "cancelled_by_id" UUID,
  ADD COLUMN "voided_by_id" UUID,
  ADD COLUMN "version" BIGINT NOT NULL DEFAULT 1;

ALTER TABLE "public"."cafe_orders"
  ADD CONSTRAINT "cafe_orders_tenant_id_outlet_id_client_uuid_key" UNIQUE ("tenant_id", "outlet_id", "client_uuid");
CREATE INDEX "cafe_orders_tenant_id_outlet_id_lifecycle_status_idx" ON "public"."cafe_orders"("tenant_id", "outlet_id", "lifecycle_status");

-- Backfill integer NPR -> BIGINT paisa deterministically
UPDATE "public"."shifts"
SET
  "opening_float_paisa" = "opening_float"::bigint * 100,
  "counted_cash_paisa" = CASE WHEN "counted_cash" IS NOT NULL THEN "counted_cash"::bigint * 100 ELSE NULL END,
  "expected_cash_paisa" = CASE WHEN "expected_cash" IS NOT NULL THEN "expected_cash"::bigint * 100 ELSE NULL END;

UPDATE "public"."cafe_orders"
SET
  "subtotal_paisa" = "subtotal_npr"::bigint * 100,
  "discount_paisa" = "discount_npr"::bigint * 100,
  "vat_paisa" = "vat_npr"::bigint * 100,
  "total_paisa" = "total_npr"::bigint * 100,
  "taxable_base_paisa" = GREATEST(0, ("subtotal_npr"::bigint - "discount_npr"::bigint) * 100),
  "lifecycle_status" = CASE
    WHEN "status" = 'paid' THEN 'completed'::"public"."OrderLifecycleStatus"
    WHEN "status" = 'voided' THEN 'voided'::"public"."OrderLifecycleStatus"
    WHEN "status" = 'refunded' THEN 'completed'::"public"."OrderLifecycleStatus"
    ELSE 'confirmed'::"public"."OrderLifecycleStatus"
  END,
  "fulfillment_status" = CASE
    WHEN "status" = 'preparing' THEN 'preparing'::"public"."FulfillmentStatus"
    WHEN "status" = 'ready' THEN 'ready'::"public"."FulfillmentStatus"
    WHEN "status" = 'paid' THEN 'served'::"public"."FulfillmentStatus"
    ELSE 'queued'::"public"."FulfillmentStatus"
  END,
  "payment_status" = CASE
    WHEN "status" = 'paid' THEN 'paid'::"public"."OrderPaymentStatus"
    WHEN "status" = 'refunded' THEN 'refunded'::"public"."OrderPaymentStatus"
    ELSE 'unpaid'::"public"."OrderPaymentStatus"
  END;

-- 5. Order Items, Modifiers, Sequences, Idempotency
CREATE TABLE "public"."order_items" (
  "order_item_id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "tenant_id" UUID NOT NULL,
  "order_id" UUID NOT NULL,
  "menu_item_id" UUID,
  "variant_id" UUID,
  "item_name_snapshot" TEXT NOT NULL,
  "variant_name_snapshot" TEXT,
  "tax_category_snapshot" TEXT NOT NULL DEFAULT 'taxable',
  "quantity" INTEGER NOT NULL,
  "unit_price_paisa" BIGINT NOT NULL,
  "modifiers_unit_paisa" BIGINT NOT NULL DEFAULT 0,
  "line_subtotal_paisa" BIGINT NOT NULL,
  "line_discount_paisa" BIGINT NOT NULL DEFAULT 0,
  "line_service_charge_paisa" BIGINT NOT NULL DEFAULT 0,
  "line_vat_paisa" BIGINT NOT NULL DEFAULT 0,
  "line_total_paisa" BIGINT NOT NULL,
  "catalog_version_snapshot" BIGINT,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "order_items_pkey" PRIMARY KEY ("order_item_id"),
  CONSTRAINT "order_items_qty_check" CHECK ("quantity" > 0),
  CONSTRAINT "order_items_nonneg_check" CHECK ("unit_price_paisa" >= 0 AND "line_subtotal_paisa" >= 0 AND "line_total_paisa" >= 0),
  CONSTRAINT "order_items_tenant_id_order_item_id_key" UNIQUE ("tenant_id", "order_item_id"),
  CONSTRAINT "order_items_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("tenantId") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "order_items_tenant_order_fk" FOREIGN KEY ("tenant_id", "order_id") REFERENCES "public"."cafe_orders"("tenant_id", "order_id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "order_items_tenant_id_order_id_idx" ON "public"."order_items"("tenant_id", "order_id");

CREATE TABLE "public"."order_item_modifiers" (
  "order_item_modifier_id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "tenant_id" UUID NOT NULL,
  "order_item_id" UUID NOT NULL,
  "modifier_id" UUID,
  "title_snapshot" TEXT NOT NULL,
  "price_delta_paisa" BIGINT NOT NULL,
  "quantity" INTEGER NOT NULL DEFAULT 1,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "order_item_modifiers_pkey" PRIMARY KEY ("order_item_modifier_id"),
  CONSTRAINT "order_item_modifiers_qty_check" CHECK ("quantity" > 0),
  CONSTRAINT "order_item_modifiers_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("tenantId") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "order_item_modifiers_tenant_item_fk" FOREIGN KEY ("tenant_id", "order_item_id") REFERENCES "public"."order_items"("tenant_id", "order_item_id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "order_item_modifiers_tenant_id_order_item_id_idx" ON "public"."order_item_modifiers"("tenant_id", "order_item_id");

CREATE TABLE "public"."order_sequences" (
  "sequence_id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "tenant_id" UUID NOT NULL,
  "outlet_id" UUID NOT NULL,
  "business_date" TEXT NOT NULL,
  "last_value" INTEGER NOT NULL DEFAULT 0,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "order_sequences_pkey" PRIMARY KEY ("sequence_id"),
  CONSTRAINT "order_sequences_tenant_id_outlet_id_business_date_key" UNIQUE ("tenant_id", "outlet_id", "business_date"),
  CONSTRAINT "order_sequences_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("tenantId") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "order_sequences_tenant_outlet_fk" FOREIGN KEY ("tenant_id", "outlet_id") REFERENCES "public"."outlets"("tenant_id", "outletId") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE TABLE "public"."idempotency_records" (
  "idempotency_id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "tenant_id" UUID NOT NULL,
  "outlet_id" UUID NOT NULL,
  "actor_id" UUID NOT NULL,
  "operation" TEXT NOT NULL,
  "idempotency_key" TEXT NOT NULL,
  "request_hash" TEXT NOT NULL,
  "response_status" INTEGER NOT NULL,
  "response_body" JSONB NOT NULL,
  "resource_id" UUID,
  "expires_at" TIMESTAMPTZ(6) NOT NULL,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "idempotency_records_pkey" PRIMARY KEY ("idempotency_id"),
  CONSTRAINT "idempotency_records_scope_key" UNIQUE ("tenant_id", "outlet_id", "actor_id", "operation", "idempotency_key"),
  CONSTRAINT "idempotency_records_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("tenantId") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "idempotency_records_tenant_outlet_fk" FOREIGN KEY ("tenant_id", "outlet_id") REFERENCES "public"."outlets"("tenant_id", "outletId") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "idempotency_records_tenant_id_expires_at_idx" ON "public"."idempotency_records"("tenant_id", "expires_at");

-- 6. Enable & FORCE Row-Level Security and grant runtime role privileges on ALL 13 new tenant tables
DO $$
DECLARE
  t text;
  phase2_tenant_tables text[] := ARRAY[
    'categories',
    'menu_items',
    'item_variants',
    'item_outlet_overrides',
    'modifier_groups',
    'modifiers',
    'item_modifier_groups',
    'outlet_pricing_configs',
    'price_quotes',
    'order_items',
    'order_item_modifiers',
    'order_sequences',
    'idempotency_records'
  ];
BEGIN
  FOREACH t IN ARRAY phase2_tenant_tables LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', t);
    EXECUTE format('ALTER TABLE public.%I FORCE ROW LEVEL SECURITY;', t);
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I;', t || '_tenant_isolation', t);
    EXECUTE format(
      'CREATE POLICY %I ON public.%I FOR ALL USING (tenant_id = NULLIF(current_setting(''app.tenant_id'', true), '''')::uuid) WITH CHECK (tenant_id = NULLIF(current_setting(''app.tenant_id'', true), '''')::uuid);',
      t || '_tenant_isolation',
      t
    );
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'chiyapos_runtime') THEN
      EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.%I TO chiyapos_runtime;', t);
    END IF;
  END LOOP;
END $$;
