-- CreateEnum
CREATE TYPE "UnitDimension" AS ENUM ('mass', 'volume', 'count');

-- CreateEnum
CREATE TYPE "BaseUnit" AS ENUM ('g', 'ml', 'piece');

-- CreateEnum
CREATE TYPE "RecipeVersionStatus" AS ENUM ('draft', 'published', 'archived');

-- CreateEnum
CREATE TYPE "StockMovementType" AS ENUM ('opening', 'receive', 'consumption', 'adjustment', 'count_variance', 'waste', 'transfer_out', 'transfer_in', 'supplier_return', 'reversal');

-- CreateEnum
CREATE TYPE "InventoryEffectKind" AS ENUM ('consumption', 'waste', 'reversal');

-- CreateEnum
CREATE TYPE "InventoryEffectStatus" AS ENUM ('posted', 'pending', 'failed');

-- CreateEnum
CREATE TYPE "InventoryAlertStatus" AS ENUM ('open', 'acknowledged', 'resolved');

-- CreateEnum
CREATE TYPE "PurchaseOrderStatus" AS ENUM ('draft', 'approved', 'partially_received', 'received', 'cancelled');

-- CreateEnum
CREATE TYPE "StockCountStatus" AS ENUM ('draft', 'posted', 'cancelled');

-- CreateEnum
CREATE TYPE "WasteKind" AS ENUM ('raw_spoilage', 'prepared_void');

-- CreateEnum
CREATE TYPE "StockTransferStatus" AS ENUM ('draft', 'approved', 'dispatched', 'partially_received', 'received', 'cancelled');

-- CreateEnum
CREATE TYPE "PlanVisibility" AS ENUM ('public', 'private');

-- CreateEnum
CREATE TYPE "PlanVersionStatus" AS ENUM ('draft', 'published', 'archived');

-- CreateEnum
CREATE TYPE "BillingInterval" AS ENUM ('monthly', 'yearly');

-- CreateEnum
CREATE TYPE "PricingBasis" AS ENUM ('flat_plus_outlet', 'per_outlet');

-- CreateEnum
CREATE TYPE "FeatureValueType" AS ENUM ('boolean', 'integer', 'string');

-- CreateEnum
CREATE TYPE "SubscriptionLifecycleStatus" AS ENUM ('trialing', 'active', 'past_due', 'suspended', 'cancelled', 'expired');

-- CreateEnum
CREATE TYPE "RenewalMode" AS ENUM ('manual_invoice', 'auto_invoice');

-- CreateEnum
CREATE TYPE "SubscriptionChangeKind" AS ENUM ('upgrade', 'downgrade', 'renewal');

-- CreateEnum
CREATE TYPE "SubscriptionChangeTiming" AS ENUM ('immediate', 'period_end');

-- CreateEnum
CREATE TYPE "SubscriptionChangeStatus" AS ENUM ('quoted', 'applied', 'scheduled', 'cancelled');

-- CreateEnum
CREATE TYPE "SubscriptionInvoiceKind" AS ENUM ('initial', 'renewal', 'upgrade', 'adjustment');

-- CreateEnum
CREATE TYPE "SubscriptionInvoiceStatus" AS ENUM ('open', 'partially_paid', 'paid', 'void');

-- CreateEnum
CREATE TYPE "SubscriptionBillingMethod" AS ENUM ('bank_transfer', 'cash', 'fonepay', 'khalti', 'esewa');

-- CreateEnum
CREATE TYPE "BillingPaymentStatus" AS ENUM ('pending', 'verified', 'rejected');

-- CreateEnum
CREATE TYPE "SupportAccessScope" AS ENUM ('read_only', 'diagnostics');

-- AlterTable
ALTER TABLE "bill_line_allocations" ALTER COLUMN "allocation_id" DROP DEFAULT;

-- AlterTable
ALTER TABLE "bills" ALTER COLUMN "bill_id" DROP DEFAULT,
ALTER COLUMN "updated_at" DROP DEFAULT;

-- AlterTable
ALTER TABLE "cash_movements" ALTER COLUMN "movement_id" DROP DEFAULT;

-- AlterTable
ALTER TABLE "cash_registers" ALTER COLUMN "register_id" DROP DEFAULT,
ALTER COLUMN "updated_at" DROP DEFAULT;

-- AlterTable
ALTER TABLE "categories" ALTER COLUMN "category_id" DROP DEFAULT,
ALTER COLUMN "updated_at" DROP DEFAULT;

-- AlterTable
ALTER TABLE "idempotency_records" ALTER COLUMN "idempotency_id" DROP DEFAULT;

-- AlterTable
ALTER TABLE "item_outlet_overrides" ALTER COLUMN "override_id" DROP DEFAULT,
ALTER COLUMN "updated_at" DROP DEFAULT;

-- AlterTable
ALTER TABLE "item_variants" ALTER COLUMN "variant_id" DROP DEFAULT,
ALTER COLUMN "updated_at" DROP DEFAULT;

-- AlterTable
ALTER TABLE "kitchen_ticket_lines" ALTER COLUMN "ticket_line_id" DROP DEFAULT,
ALTER COLUMN "updated_at" DROP DEFAULT;

-- AlterTable
ALTER TABLE "kitchen_tickets" ALTER COLUMN "ticket_id" DROP DEFAULT,
ALTER COLUMN "updated_at" DROP DEFAULT;

-- AlterTable
ALTER TABLE "menu_items" ALTER COLUMN "item_id" DROP DEFAULT,
ALTER COLUMN "updated_at" DROP DEFAULT;

-- AlterTable
ALTER TABLE "merchant_gateway_configs" ALTER COLUMN "config_id" DROP DEFAULT,
ALTER COLUMN "updated_at" DROP DEFAULT;

-- AlterTable
ALTER TABLE "modifier_groups" ALTER COLUMN "group_id" DROP DEFAULT,
ALTER COLUMN "updated_at" DROP DEFAULT;

-- AlterTable
ALTER TABLE "modifiers" ALTER COLUMN "modifier_id" DROP DEFAULT,
ALTER COLUMN "updated_at" DROP DEFAULT;

-- AlterTable
ALTER TABLE "order_item_modifiers" ALTER COLUMN "order_item_modifier_id" DROP DEFAULT;

-- AlterTable
ALTER TABLE "order_items" ALTER COLUMN "order_item_id" DROP DEFAULT;

-- AlterTable
ALTER TABLE "order_sequences" ALTER COLUMN "sequence_id" DROP DEFAULT,
ALTER COLUMN "updated_at" DROP DEFAULT;

-- AlterTable
ALTER TABLE "outlet_pricing_configs" ALTER COLUMN "config_id" DROP DEFAULT,
ALTER COLUMN "updated_at" DROP DEFAULT;

-- AlterTable
ALTER TABLE "payment_allocations" ALTER COLUMN "payment_allocation_id" DROP DEFAULT;

-- AlterTable
ALTER TABLE "payment_attempts" ALTER COLUMN "attempt_id" DROP DEFAULT;

-- AlterTable
ALTER TABLE "payment_events" ALTER COLUMN "event_id" DROP DEFAULT;

-- AlterTable
ALTER TABLE "payment_intents" ALTER COLUMN "intent_id" DROP DEFAULT,
ALTER COLUMN "updated_at" DROP DEFAULT;

-- AlterTable
ALTER TABLE "payment_jobs" ALTER COLUMN "job_id" DROP DEFAULT,
ALTER COLUMN "updated_at" DROP DEFAULT;

-- AlterTable
ALTER TABLE "payments" ALTER COLUMN "payment_id" DROP DEFAULT;

-- AlterTable
ALTER TABLE "price_quotes" ALTER COLUMN "quote_id" DROP DEFAULT;

-- AlterTable
ALTER TABLE "print_jobs" ALTER COLUMN "print_job_id" DROP DEFAULT;

-- AlterTable
ALTER TABLE "receipts" ALTER COLUMN "receipt_id" DROP DEFAULT;

-- AlterTable
ALTER TABLE "reconciliation_items" ALTER COLUMN "item_id" DROP DEFAULT;

-- AlterTable
ALTER TABLE "reconciliation_runs" ALTER COLUMN "run_id" DROP DEFAULT;

-- AlterTable
ALTER TABLE "refund_allocations" ALTER COLUMN "refund_allocation_id" DROP DEFAULT;

-- AlterTable
ALTER TABLE "refunds" ALTER COLUMN "refund_id" DROP DEFAULT,
ALTER COLUMN "updated_at" DROP DEFAULT;

-- CreateTable
CREATE TABLE "ingredients" (
    "ingredient_id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "code" TEXT NOT NULL,
    "name_en" TEXT NOT NULL,
    "name_ne" TEXT,
    "dimension" "UnitDimension" NOT NULL,
    "base_unit" "BaseUnit" NOT NULL,
    "reorder_threshold_milli" BIGINT NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_archived" BOOLEAN NOT NULL DEFAULT false,
    "version" BIGINT NOT NULL DEFAULT 1,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "ingredients_pkey" PRIMARY KEY ("ingredient_id")
);

-- CreateTable
CREATE TABLE "unit_conversions" (
    "conversion_id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "ingredient_id" UUID NOT NULL,
    "pack_name" TEXT NOT NULL,
    "to_base_milli" BIGINT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "unit_conversions_pkey" PRIMARY KEY ("conversion_id")
);

-- CreateTable
CREATE TABLE "recipes" (
    "recipe_id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "menu_item_id" UUID NOT NULL,
    "variant_id" UUID,
    "name" TEXT NOT NULL,
    "active_version_id" UUID,
    "is_tracked" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "recipes_pkey" PRIMARY KEY ("recipe_id")
);

-- CreateTable
CREATE TABLE "recipe_versions" (
    "recipe_version_id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "recipe_id" UUID NOT NULL,
    "version_number" INTEGER NOT NULL,
    "status" "RecipeVersionStatus" NOT NULL DEFAULT 'draft',
    "yield_milli" BIGINT NOT NULL DEFAULT 1000,
    "notes" TEXT,
    "published_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "recipe_versions_pkey" PRIMARY KEY ("recipe_version_id")
);

-- CreateTable
CREATE TABLE "recipe_lines" (
    "recipe_line_id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "recipe_version_id" UUID NOT NULL,
    "ingredient_id" UUID NOT NULL,
    "modifier_id" UUID,
    "quantity_milli" BIGINT NOT NULL,
    "is_addition" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "recipe_lines_pkey" PRIMARY KEY ("recipe_line_id")
);

-- CreateTable
CREATE TABLE "stock_balances" (
    "balance_id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "outlet_id" UUID NOT NULL,
    "ingredient_id" UUID NOT NULL,
    "on_hand_milli" BIGINT NOT NULL DEFAULT 0,
    "stock_value_paisa" BIGINT NOT NULL DEFAULT 0,
    "version" BIGINT NOT NULL DEFAULT 1,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "stock_balances_pkey" PRIMARY KEY ("balance_id")
);

-- CreateTable
CREATE TABLE "stock_movements" (
    "movement_id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "outlet_id" UUID NOT NULL,
    "ingredient_id" UUID NOT NULL,
    "movement_type" "StockMovementType" NOT NULL,
    "quantity_delta_milli" BIGINT NOT NULL,
    "value_delta_paisa" BIGINT NOT NULL,
    "unit_cost_paisa_per_unit" BIGINT NOT NULL DEFAULT 0,
    "source_type" TEXT NOT NULL,
    "source_id" TEXT NOT NULL,
    "effect_key" TEXT NOT NULL,
    "reason" TEXT,
    "actor_id" UUID,
    "reversal_of_id" UUID,
    "occurred_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "posted_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "stock_movements_pkey" PRIMARY KEY ("movement_id")
);

-- CreateTable
CREATE TABLE "inventory_effects" (
    "effect_id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "outlet_id" UUID NOT NULL,
    "order_id" UUID NOT NULL,
    "order_item_id" UUID,
    "order_revision" BIGINT NOT NULL,
    "effect_kind" "InventoryEffectKind" NOT NULL,
    "effect_key" TEXT NOT NULL,
    "status" "InventoryEffectStatus" NOT NULL DEFAULT 'posted',
    "details" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "inventory_effects_pkey" PRIMARY KEY ("effect_id")
);

-- CreateTable
CREATE TABLE "inventory_alerts" (
    "alert_id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "outlet_id" UUID NOT NULL,
    "ingredient_id" UUID NOT NULL,
    "status" "InventoryAlertStatus" NOT NULL DEFAULT 'open',
    "on_hand_milli" BIGINT NOT NULL,
    "threshold_milli" BIGINT NOT NULL,
    "acknowledged_by_id" UUID,
    "acknowledged_at" TIMESTAMPTZ(6),
    "resolved_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "inventory_alerts_pkey" PRIMARY KEY ("alert_id")
);

-- CreateTable
CREATE TABLE "suppliers" (
    "supplier_id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "phone" TEXT,
    "email" TEXT,
    "address" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "suppliers_pkey" PRIMARY KEY ("supplier_id")
);

-- CreateTable
CREATE TABLE "purchase_orders" (
    "po_id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "outlet_id" UUID NOT NULL,
    "supplier_id" UUID NOT NULL,
    "po_number" TEXT NOT NULL,
    "status" "PurchaseOrderStatus" NOT NULL DEFAULT 'draft',
    "subtotal_paisa" BIGINT NOT NULL DEFAULT 0,
    "tax_paisa" BIGINT NOT NULL DEFAULT 0,
    "freight_paisa" BIGINT NOT NULL DEFAULT 0,
    "total_paisa" BIGINT NOT NULL DEFAULT 0,
    "notes" TEXT,
    "approved_by_id" UUID,
    "approved_at" TIMESTAMPTZ(6),
    "created_by_id" UUID NOT NULL,
    "version" BIGINT NOT NULL DEFAULT 1,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "purchase_orders_pkey" PRIMARY KEY ("po_id")
);

-- CreateTable
CREATE TABLE "purchase_order_lines" (
    "po_line_id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "po_id" UUID NOT NULL,
    "ingredient_id" UUID NOT NULL,
    "ordered_milli" BIGINT NOT NULL,
    "received_milli" BIGINT NOT NULL DEFAULT 0,
    "unit_cost_paisa" BIGINT NOT NULL,
    "line_total_paisa" BIGINT NOT NULL,

    CONSTRAINT "purchase_order_lines_pkey" PRIMARY KEY ("po_line_id")
);

-- CreateTable
CREATE TABLE "goods_receipts" (
    "receipt_id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "outlet_id" UUID NOT NULL,
    "po_id" UUID NOT NULL,
    "receipt_number" TEXT NOT NULL,
    "idempotency_key" TEXT NOT NULL,
    "total_value_paisa" BIGINT NOT NULL,
    "notes" TEXT,
    "received_by_id" UUID NOT NULL,
    "received_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "goods_receipts_pkey" PRIMARY KEY ("receipt_id")
);

-- CreateTable
CREATE TABLE "goods_receipt_lines" (
    "receipt_line_id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "receipt_id" UUID NOT NULL,
    "po_line_id" UUID NOT NULL,
    "ingredient_id" UUID NOT NULL,
    "received_milli" BIGINT NOT NULL,
    "allocated_cost_paisa" BIGINT NOT NULL,

    CONSTRAINT "goods_receipt_lines_pkey" PRIMARY KEY ("receipt_line_id")
);

-- CreateTable
CREATE TABLE "stock_counts" (
    "count_id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "outlet_id" UUID NOT NULL,
    "count_number" TEXT NOT NULL,
    "status" "StockCountStatus" NOT NULL DEFAULT 'draft',
    "ledger_version_snapshot" BIGINT NOT NULL DEFAULT 0,
    "notes" TEXT,
    "created_by_id" UUID NOT NULL,
    "posted_by_id" UUID,
    "posted_at" TIMESTAMPTZ(6),
    "version" BIGINT NOT NULL DEFAULT 1,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "stock_counts_pkey" PRIMARY KEY ("count_id")
);

-- CreateTable
CREATE TABLE "stock_count_lines" (
    "count_line_id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "count_id" UUID NOT NULL,
    "ingredient_id" UUID NOT NULL,
    "expected_milli" BIGINT NOT NULL,
    "counted_milli" BIGINT NOT NULL,
    "variance_milli" BIGINT NOT NULL,

    CONSTRAINT "stock_count_lines_pkey" PRIMARY KEY ("count_line_id")
);

-- CreateTable
CREATE TABLE "stock_adjustments" (
    "adjustment_id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "outlet_id" UUID NOT NULL,
    "ingredient_id" UUID NOT NULL,
    "quantity_delta_milli" BIGINT NOT NULL,
    "value_delta_paisa" BIGINT NOT NULL,
    "reason" TEXT NOT NULL,
    "approved_by_id" UUID NOT NULL,
    "created_by_id" UUID NOT NULL,
    "idempotency_key" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "stock_adjustments_pkey" PRIMARY KEY ("adjustment_id")
);

-- CreateTable
CREATE TABLE "waste_records" (
    "waste_id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "outlet_id" UUID NOT NULL,
    "ingredient_id" UUID NOT NULL,
    "quantity_milli" BIGINT NOT NULL,
    "cost_value_paisa" BIGINT NOT NULL,
    "waste_kind" "WasteKind" NOT NULL DEFAULT 'raw_spoilage',
    "reason" TEXT NOT NULL,
    "operator_id" UUID NOT NULL,
    "approved_by_id" UUID,
    "order_id" UUID,
    "idempotency_key" TEXT NOT NULL,
    "occurred_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "waste_records_pkey" PRIMARY KEY ("waste_id")
);

-- CreateTable
CREATE TABLE "stock_transfers" (
    "transfer_id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "from_outlet_id" UUID NOT NULL,
    "to_outlet_id" UUID NOT NULL,
    "transfer_number" TEXT NOT NULL,
    "status" "StockTransferStatus" NOT NULL DEFAULT 'draft',
    "notes" TEXT,
    "dispatched_by_id" UUID,
    "dispatched_at" TIMESTAMPTZ(6),
    "received_by_id" UUID,
    "received_at" TIMESTAMPTZ(6),
    "version" BIGINT NOT NULL DEFAULT 1,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "stock_transfers_pkey" PRIMARY KEY ("transfer_id")
);

-- CreateTable
CREATE TABLE "stock_transfer_lines" (
    "transfer_line_id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "transfer_id" UUID NOT NULL,
    "ingredient_id" UUID NOT NULL,
    "requested_milli" BIGINT NOT NULL,
    "dispatched_milli" BIGINT NOT NULL DEFAULT 0,
    "received_milli" BIGINT NOT NULL DEFAULT 0,
    "dispatched_value_paisa" BIGINT NOT NULL DEFAULT 0,
    "received_value_paisa" BIGINT NOT NULL DEFAULT 0,

    CONSTRAINT "stock_transfer_lines_pkey" PRIMARY KEY ("transfer_line_id")
);

-- CreateTable
CREATE TABLE "plans" (
    "plan_id" UUID NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "visibility" "PlanVisibility" NOT NULL DEFAULT 'public',
    "is_archived" BOOLEAN NOT NULL DEFAULT false,
    "display_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "plans_pkey" PRIMARY KEY ("plan_id")
);

-- CreateTable
CREATE TABLE "plan_versions" (
    "version_id" UUID NOT NULL,
    "plan_id" UUID NOT NULL,
    "version_number" INTEGER NOT NULL,
    "status" "PlanVersionStatus" NOT NULL DEFAULT 'draft',
    "billing_interval" "BillingInterval" NOT NULL DEFAULT 'monthly',
    "pricing_basis" "PricingBasis" NOT NULL DEFAULT 'flat_plus_outlet',
    "base_price_paisa" BIGINT NOT NULL DEFAULT 0,
    "outlet_unit_price_paisa" BIGINT NOT NULL DEFAULT 0,
    "included_outlets" INTEGER NOT NULL DEFAULT 1,
    "max_outlets" INTEGER,
    "max_staff" INTEGER,
    "trial_days" INTEGER NOT NULL DEFAULT 14,
    "grace_days" INTEGER NOT NULL DEFAULT 7,
    "audit_window_days" INTEGER NOT NULL DEFAULT 30,
    "currency" TEXT NOT NULL DEFAULT 'NPR',
    "effective_at" TIMESTAMPTZ(6),
    "published_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "plan_versions_pkey" PRIMARY KEY ("version_id")
);

-- CreateTable
CREATE TABLE "feature_definitions" (
    "feature_key" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "value_type" "FeatureValueType" NOT NULL,
    "default_value" JSONB NOT NULL,
    "is_implemented" BOOLEAN NOT NULL DEFAULT true,
    "requires_qualification" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "feature_definitions_pkey" PRIMARY KEY ("feature_key")
);

-- CreateTable
CREATE TABLE "plan_features" (
    "plan_feature_id" UUID NOT NULL,
    "plan_version_id" UUID NOT NULL,
    "feature_key" TEXT NOT NULL,
    "value" JSONB NOT NULL,
    "is_unlimited" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "plan_features_pkey" PRIMARY KEY ("plan_feature_id")
);

-- CreateTable
CREATE TABLE "tenant_feature_overrides" (
    "override_id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "feature_key" TEXT NOT NULL,
    "value" JSONB NOT NULL,
    "is_unlimited" BOOLEAN NOT NULL DEFAULT false,
    "reason" TEXT NOT NULL,
    "approved_by_id" UUID,
    "starts_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "ends_at" TIMESTAMPTZ(6),
    "revoked_at" TIMESTAMPTZ(6),
    "version" BIGINT NOT NULL DEFAULT 1,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "tenant_feature_overrides_pkey" PRIMARY KEY ("override_id")
);

-- CreateTable
CREATE TABLE "subscriptions" (
    "subscription_id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "plan_version_id" UUID NOT NULL,
    "status" "SubscriptionLifecycleStatus" NOT NULL DEFAULT 'trialing',
    "trial_ends_at" TIMESTAMPTZ(6),
    "period_start" TIMESTAMPTZ(6) NOT NULL,
    "period_end" TIMESTAMPTZ(6) NOT NULL,
    "grace_ends_at" TIMESTAMPTZ(6),
    "cancel_at_period_end" BOOLEAN NOT NULL DEFAULT false,
    "renewal_mode" "RenewalMode" NOT NULL DEFAULT 'manual_invoice',
    "manual_security_hold" BOOLEAN NOT NULL DEFAULT false,
    "version" BIGINT NOT NULL DEFAULT 1,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "subscriptions_pkey" PRIMARY KEY ("subscription_id")
);

-- CreateTable
CREATE TABLE "subscription_changes" (
    "change_id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "subscription_id" UUID NOT NULL,
    "from_plan_version_id" UUID NOT NULL,
    "to_plan_version_id" UUID NOT NULL,
    "change_kind" "SubscriptionChangeKind" NOT NULL,
    "timing" "SubscriptionChangeTiming" NOT NULL,
    "status" "SubscriptionChangeStatus" NOT NULL DEFAULT 'quoted',
    "quote_amount_paisa" BIGINT NOT NULL DEFAULT 0,
    "credit_paisa" BIGINT NOT NULL DEFAULT 0,
    "debit_paisa" BIGINT NOT NULL DEFAULT 0,
    "billable_outlets" INTEGER NOT NULL DEFAULT 1,
    "idempotency_key" TEXT NOT NULL,
    "reason" TEXT,
    "requested_by_id" UUID,
    "effective_at" TIMESTAMPTZ(6) NOT NULL,
    "expires_at" TIMESTAMPTZ(6) NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "subscription_changes_pkey" PRIMARY KEY ("change_id")
);

-- CreateTable
CREATE TABLE "subscription_invoices" (
    "invoice_id" UUID NOT NULL,
    "invoice_number" TEXT NOT NULL,
    "tenant_id" UUID NOT NULL,
    "subscription_id" UUID NOT NULL,
    "plan_version_id" UUID NOT NULL,
    "period_key" TEXT NOT NULL,
    "kind" "SubscriptionInvoiceKind" NOT NULL,
    "status" "SubscriptionInvoiceStatus" NOT NULL DEFAULT 'open',
    "subtotal_paisa" BIGINT NOT NULL,
    "credit_paisa" BIGINT NOT NULL DEFAULT 0,
    "tax_paisa" BIGINT NOT NULL DEFAULT 0,
    "total_paisa" BIGINT NOT NULL,
    "paid_paisa" BIGINT NOT NULL DEFAULT 0,
    "currency" TEXT NOT NULL DEFAULT 'NPR',
    "due_at" TIMESTAMPTZ(6) NOT NULL,
    "issued_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "paid_at" TIMESTAMPTZ(6),
    "snapshot" JSONB NOT NULL DEFAULT '{}',
    "version" BIGINT NOT NULL DEFAULT 1,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "subscription_invoices_pkey" PRIMARY KEY ("invoice_id")
);

-- CreateTable
CREATE TABLE "subscription_invoice_lines" (
    "line_id" UUID NOT NULL,
    "invoice_id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "description" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL DEFAULT 1,
    "unit_price_paisa" BIGINT NOT NULL,
    "amount_paisa" BIGINT NOT NULL,
    "is_credit" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "subscription_invoice_lines_pkey" PRIMARY KEY ("line_id")
);

-- CreateTable
CREATE TABLE "subscription_billing_payments" (
    "billing_payment_id" UUID NOT NULL,
    "invoice_id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "method" "SubscriptionBillingMethod" NOT NULL,
    "amount_paisa" BIGINT NOT NULL,
    "reference_no" TEXT,
    "status" "BillingPaymentStatus" NOT NULL DEFAULT 'pending',
    "verified_by_id" UUID,
    "verified_at" TIMESTAMPTZ(6),
    "notes" TEXT,
    "idempotency_key" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "subscription_billing_payments_pkey" PRIMARY KEY ("billing_payment_id")
);

-- CreateTable
CREATE TABLE "support_access_grants" (
    "grant_id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "actor_id" UUID NOT NULL,
    "scope" "SupportAccessScope" NOT NULL DEFAULT 'read_only',
    "reason" TEXT NOT NULL,
    "ticket_ref" TEXT,
    "expires_at" TIMESTAMPTZ(6) NOT NULL,
    "revoked_at" TIMESTAMPTZ(6),
    "revoked_by_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "support_access_grants_pkey" PRIMARY KEY ("grant_id")
);

-- CreateIndex
CREATE INDEX "ingredients_tenant_id_is_archived_is_active_idx" ON "ingredients"("tenant_id", "is_archived", "is_active");

-- CreateIndex
CREATE UNIQUE INDEX "ingredients_tenant_id_code_key" ON "ingredients"("tenant_id", "code");

-- CreateIndex
CREATE UNIQUE INDEX "ingredients_tenant_id_ingredient_id_key" ON "ingredients"("tenant_id", "ingredient_id");

-- CreateIndex
CREATE UNIQUE INDEX "unit_conversions_tenant_id_ingredient_id_pack_name_key" ON "unit_conversions"("tenant_id", "ingredient_id", "pack_name");

-- CreateIndex
CREATE UNIQUE INDEX "recipes_tenant_id_menu_item_id_variant_id_key" ON "recipes"("tenant_id", "menu_item_id", "variant_id");

-- CreateIndex
CREATE UNIQUE INDEX "recipes_tenant_id_recipe_id_key" ON "recipes"("tenant_id", "recipe_id");

-- CreateIndex
CREATE UNIQUE INDEX "recipe_versions_recipe_id_version_number_key" ON "recipe_versions"("recipe_id", "version_number");

-- CreateIndex
CREATE UNIQUE INDEX "recipe_versions_tenant_id_recipe_version_id_key" ON "recipe_versions"("tenant_id", "recipe_version_id");

-- CreateIndex
CREATE INDEX "recipe_lines_tenant_id_recipe_version_id_idx" ON "recipe_lines"("tenant_id", "recipe_version_id");

-- CreateIndex
CREATE UNIQUE INDEX "stock_balances_tenant_id_outlet_id_ingredient_id_key" ON "stock_balances"("tenant_id", "outlet_id", "ingredient_id");

-- CreateIndex
CREATE INDEX "stock_movements_tenant_id_outlet_id_ingredient_id_posted_at_idx" ON "stock_movements"("tenant_id", "outlet_id", "ingredient_id", "posted_at");

-- CreateIndex
CREATE INDEX "stock_movements_tenant_id_source_type_source_id_idx" ON "stock_movements"("tenant_id", "source_type", "source_id");

-- CreateIndex
CREATE UNIQUE INDEX "stock_movements_tenant_id_effect_key_key" ON "stock_movements"("tenant_id", "effect_key");

-- CreateIndex
CREATE INDEX "inventory_effects_tenant_id_order_id_idx" ON "inventory_effects"("tenant_id", "order_id");

-- CreateIndex
CREATE UNIQUE INDEX "inventory_effects_tenant_id_effect_key_key" ON "inventory_effects"("tenant_id", "effect_key");

-- CreateIndex
CREATE INDEX "inventory_alerts_tenant_id_outlet_id_status_idx" ON "inventory_alerts"("tenant_id", "outlet_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "suppliers_tenant_id_code_key" ON "suppliers"("tenant_id", "code");

-- CreateIndex
CREATE UNIQUE INDEX "suppliers_tenant_id_supplier_id_key" ON "suppliers"("tenant_id", "supplier_id");

-- CreateIndex
CREATE INDEX "purchase_orders_tenant_id_outlet_id_status_idx" ON "purchase_orders"("tenant_id", "outlet_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "purchase_orders_tenant_id_po_number_key" ON "purchase_orders"("tenant_id", "po_number");

-- CreateIndex
CREATE UNIQUE INDEX "purchase_orders_tenant_id_po_id_key" ON "purchase_orders"("tenant_id", "po_id");

-- CreateIndex
CREATE INDEX "purchase_order_lines_tenant_id_po_id_idx" ON "purchase_order_lines"("tenant_id", "po_id");

-- CreateIndex
CREATE UNIQUE INDEX "purchase_order_lines_tenant_id_po_line_id_key" ON "purchase_order_lines"("tenant_id", "po_line_id");

-- CreateIndex
CREATE UNIQUE INDEX "goods_receipts_tenant_id_idempotency_key_key" ON "goods_receipts"("tenant_id", "idempotency_key");

-- CreateIndex
CREATE UNIQUE INDEX "goods_receipts_tenant_id_receipt_number_key" ON "goods_receipts"("tenant_id", "receipt_number");

-- CreateIndex
CREATE UNIQUE INDEX "goods_receipts_tenant_id_receipt_id_key" ON "goods_receipts"("tenant_id", "receipt_id");

-- CreateIndex
CREATE INDEX "goods_receipt_lines_tenant_id_receipt_id_idx" ON "goods_receipt_lines"("tenant_id", "receipt_id");

-- CreateIndex
CREATE UNIQUE INDEX "stock_counts_tenant_id_count_number_key" ON "stock_counts"("tenant_id", "count_number");

-- CreateIndex
CREATE UNIQUE INDEX "stock_counts_tenant_id_count_id_key" ON "stock_counts"("tenant_id", "count_id");

-- CreateIndex
CREATE UNIQUE INDEX "stock_count_lines_tenant_id_count_id_ingredient_id_key" ON "stock_count_lines"("tenant_id", "count_id", "ingredient_id");

-- CreateIndex
CREATE UNIQUE INDEX "stock_adjustments_tenant_id_idempotency_key_key" ON "stock_adjustments"("tenant_id", "idempotency_key");

-- CreateIndex
CREATE UNIQUE INDEX "waste_records_tenant_id_idempotency_key_key" ON "waste_records"("tenant_id", "idempotency_key");

-- CreateIndex
CREATE INDEX "stock_transfers_tenant_id_status_idx" ON "stock_transfers"("tenant_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "stock_transfers_tenant_id_transfer_number_key" ON "stock_transfers"("tenant_id", "transfer_number");

-- CreateIndex
CREATE UNIQUE INDEX "stock_transfers_tenant_id_transfer_id_key" ON "stock_transfers"("tenant_id", "transfer_id");

-- CreateIndex
CREATE UNIQUE INDEX "stock_transfer_lines_tenant_id_transfer_id_ingredient_id_key" ON "stock_transfer_lines"("tenant_id", "transfer_id", "ingredient_id");

-- CreateIndex
CREATE UNIQUE INDEX "plans_code_key" ON "plans"("code");

-- CreateIndex
CREATE INDEX "plan_versions_status_effective_at_idx" ON "plan_versions"("status", "effective_at");

-- CreateIndex
CREATE UNIQUE INDEX "plan_versions_plan_id_version_number_key" ON "plan_versions"("plan_id", "version_number");

-- CreateIndex
CREATE UNIQUE INDEX "plan_features_plan_version_id_feature_key_key" ON "plan_features"("plan_version_id", "feature_key");

-- CreateIndex
CREATE INDEX "tenant_feature_overrides_tenant_id_feature_key_revoked_at_idx" ON "tenant_feature_overrides"("tenant_id", "feature_key", "revoked_at");

-- CreateIndex
CREATE INDEX "subscriptions_tenant_id_status_idx" ON "subscriptions"("tenant_id", "status");

-- CreateIndex
CREATE INDEX "subscriptions_status_period_end_idx" ON "subscriptions"("status", "period_end");

-- CreateIndex
CREATE INDEX "subscription_changes_subscription_id_status_idx" ON "subscription_changes"("subscription_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "subscription_changes_tenant_id_idempotency_key_key" ON "subscription_changes"("tenant_id", "idempotency_key");

-- CreateIndex
CREATE UNIQUE INDEX "subscription_invoices_invoice_number_key" ON "subscription_invoices"("invoice_number");

-- CreateIndex
CREATE INDEX "subscription_invoices_tenant_id_status_idx" ON "subscription_invoices"("tenant_id", "status");

-- CreateIndex
CREATE INDEX "subscription_invoices_status_due_at_idx" ON "subscription_invoices"("status", "due_at");

-- CreateIndex
CREATE UNIQUE INDEX "subscription_invoices_tenant_id_period_key_kind_key" ON "subscription_invoices"("tenant_id", "period_key", "kind");

-- CreateIndex
CREATE INDEX "subscription_invoice_lines_invoice_id_idx" ON "subscription_invoice_lines"("invoice_id");

-- CreateIndex
CREATE INDEX "subscription_billing_payments_invoice_id_status_idx" ON "subscription_billing_payments"("invoice_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "subscription_billing_payments_tenant_id_idempotency_key_key" ON "subscription_billing_payments"("tenant_id", "idempotency_key");

-- CreateIndex
CREATE INDEX "support_access_grants_tenant_id_actor_id_expires_at_idx" ON "support_access_grants"("tenant_id", "actor_id", "expires_at");

-- AddForeignKey
ALTER TABLE "ingredients" ADD CONSTRAINT "ingredients_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("tenantId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "unit_conversions" ADD CONSTRAINT "unit_conversions_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("tenantId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "unit_conversions" ADD CONSTRAINT "unit_conversions_tenant_id_ingredient_id_fkey" FOREIGN KEY ("tenant_id", "ingredient_id") REFERENCES "ingredients"("tenant_id", "ingredient_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "recipes" ADD CONSTRAINT "recipes_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("tenantId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "recipes" ADD CONSTRAINT "recipes_tenant_id_menu_item_id_fkey" FOREIGN KEY ("tenant_id", "menu_item_id") REFERENCES "menu_items"("tenant_id", "item_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "recipe_versions" ADD CONSTRAINT "recipe_versions_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("tenantId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "recipe_versions" ADD CONSTRAINT "recipe_versions_tenant_id_recipe_id_fkey" FOREIGN KEY ("tenant_id", "recipe_id") REFERENCES "recipes"("tenant_id", "recipe_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "recipe_lines" ADD CONSTRAINT "recipe_lines_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("tenantId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "recipe_lines" ADD CONSTRAINT "recipe_lines_tenant_id_recipe_version_id_fkey" FOREIGN KEY ("tenant_id", "recipe_version_id") REFERENCES "recipe_versions"("tenant_id", "recipe_version_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "recipe_lines" ADD CONSTRAINT "recipe_lines_tenant_id_ingredient_id_fkey" FOREIGN KEY ("tenant_id", "ingredient_id") REFERENCES "ingredients"("tenant_id", "ingredient_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_balances" ADD CONSTRAINT "stock_balances_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("tenantId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_balances" ADD CONSTRAINT "stock_balances_outlet_id_fkey" FOREIGN KEY ("outlet_id") REFERENCES "outlets"("outletId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_balances" ADD CONSTRAINT "stock_balances_tenant_id_ingredient_id_fkey" FOREIGN KEY ("tenant_id", "ingredient_id") REFERENCES "ingredients"("tenant_id", "ingredient_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_movements" ADD CONSTRAINT "stock_movements_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("tenantId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_movements" ADD CONSTRAINT "stock_movements_outlet_id_fkey" FOREIGN KEY ("outlet_id") REFERENCES "outlets"("outletId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_movements" ADD CONSTRAINT "stock_movements_tenant_id_ingredient_id_fkey" FOREIGN KEY ("tenant_id", "ingredient_id") REFERENCES "ingredients"("tenant_id", "ingredient_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventory_effects" ADD CONSTRAINT "inventory_effects_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("tenantId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventory_effects" ADD CONSTRAINT "inventory_effects_outlet_id_fkey" FOREIGN KEY ("outlet_id") REFERENCES "outlets"("outletId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventory_alerts" ADD CONSTRAINT "inventory_alerts_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("tenantId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventory_alerts" ADD CONSTRAINT "inventory_alerts_outlet_id_fkey" FOREIGN KEY ("outlet_id") REFERENCES "outlets"("outletId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inventory_alerts" ADD CONSTRAINT "inventory_alerts_tenant_id_ingredient_id_fkey" FOREIGN KEY ("tenant_id", "ingredient_id") REFERENCES "ingredients"("tenant_id", "ingredient_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "menu_items" ADD CONSTRAINT "menu_items_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "categories"("category_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "item_variants" ADD CONSTRAINT "item_variants_item_id_fkey" FOREIGN KEY ("item_id") REFERENCES "menu_items"("item_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "item_outlet_overrides" ADD CONSTRAINT "item_outlet_overrides_outlet_id_fkey" FOREIGN KEY ("outlet_id") REFERENCES "outlets"("outletId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "item_outlet_overrides" ADD CONSTRAINT "item_outlet_overrides_item_id_fkey" FOREIGN KEY ("item_id") REFERENCES "menu_items"("item_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "item_outlet_overrides" ADD CONSTRAINT "item_outlet_overrides_variant_id_fkey" FOREIGN KEY ("variant_id") REFERENCES "item_variants"("variant_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "modifiers" ADD CONSTRAINT "modifiers_group_id_fkey" FOREIGN KEY ("group_id") REFERENCES "modifier_groups"("group_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "item_modifier_groups" ADD CONSTRAINT "item_modifier_groups_item_id_fkey" FOREIGN KEY ("item_id") REFERENCES "menu_items"("item_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "item_modifier_groups" ADD CONSTRAINT "item_modifier_groups_group_id_fkey" FOREIGN KEY ("group_id") REFERENCES "modifier_groups"("group_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "merchant_gateway_configs" ADD CONSTRAINT "merchant_gateway_configs_outlet_id_fkey" FOREIGN KEY ("outlet_id") REFERENCES "outlets"("outletId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bills" ADD CONSTRAINT "bills_outlet_id_fkey" FOREIGN KEY ("outlet_id") REFERENCES "outlets"("outletId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bills" ADD CONSTRAINT "bills_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "cafe_orders"("order_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bill_line_allocations" ADD CONSTRAINT "bill_line_allocations_bill_id_fkey" FOREIGN KEY ("bill_id") REFERENCES "bills"("bill_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payment_intents" ADD CONSTRAINT "payment_intents_outlet_id_fkey" FOREIGN KEY ("outlet_id") REFERENCES "outlets"("outletId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payment_intents" ADD CONSTRAINT "payment_intents_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "cafe_orders"("order_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payment_intents" ADD CONSTRAINT "payment_intents_bill_id_fkey" FOREIGN KEY ("bill_id") REFERENCES "bills"("bill_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payment_intents" ADD CONSTRAINT "payment_intents_config_id_fkey" FOREIGN KEY ("config_id") REFERENCES "merchant_gateway_configs"("config_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payment_attempts" ADD CONSTRAINT "payment_attempts_intent_id_fkey" FOREIGN KEY ("intent_id") REFERENCES "payment_intents"("intent_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payments" ADD CONSTRAINT "payments_outlet_id_fkey" FOREIGN KEY ("outlet_id") REFERENCES "outlets"("outletId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payments" ADD CONSTRAINT "payments_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "cafe_orders"("order_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payments" ADD CONSTRAINT "payments_bill_id_fkey" FOREIGN KEY ("bill_id") REFERENCES "bills"("bill_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payments" ADD CONSTRAINT "payments_intent_id_fkey" FOREIGN KEY ("intent_id") REFERENCES "payment_intents"("intent_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payment_allocations" ADD CONSTRAINT "payment_allocations_payment_id_fkey" FOREIGN KEY ("payment_id") REFERENCES "payments"("payment_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payment_allocations" ADD CONSTRAINT "payment_allocations_bill_id_fkey" FOREIGN KEY ("bill_id") REFERENCES "bills"("bill_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payment_events" ADD CONSTRAINT "payment_events_intent_id_fkey" FOREIGN KEY ("intent_id") REFERENCES "payment_intents"("intent_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "refunds" ADD CONSTRAINT "refunds_outlet_id_fkey" FOREIGN KEY ("outlet_id") REFERENCES "outlets"("outletId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "refunds" ADD CONSTRAINT "refunds_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "cafe_orders"("order_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "refunds" ADD CONSTRAINT "refunds_payment_id_fkey" FOREIGN KEY ("payment_id") REFERENCES "payments"("payment_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "refund_allocations" ADD CONSTRAINT "refund_allocations_refund_id_fkey" FOREIGN KEY ("refund_id") REFERENCES "refunds"("refund_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "refund_allocations" ADD CONSTRAINT "refund_allocations_payment_allocation_id_fkey" FOREIGN KEY ("payment_allocation_id") REFERENCES "payment_allocations"("payment_allocation_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reconciliation_runs" ADD CONSTRAINT "reconciliation_runs_outlet_id_fkey" FOREIGN KEY ("outlet_id") REFERENCES "outlets"("outletId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reconciliation_items" ADD CONSTRAINT "reconciliation_items_run_id_fkey" FOREIGN KEY ("run_id") REFERENCES "reconciliation_runs"("run_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payment_jobs" ADD CONSTRAINT "payment_jobs_intent_id_fkey" FOREIGN KEY ("intent_id") REFERENCES "payment_intents"("intent_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "order_items" ADD CONSTRAINT "order_items_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "cafe_orders"("order_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "order_item_modifiers" ADD CONSTRAINT "order_item_modifiers_order_item_id_fkey" FOREIGN KEY ("order_item_id") REFERENCES "order_items"("order_item_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "order_sequences" ADD CONSTRAINT "order_sequences_outlet_id_fkey" FOREIGN KEY ("outlet_id") REFERENCES "outlets"("outletId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "idempotency_records" ADD CONSTRAINT "idempotency_records_outlet_id_fkey" FOREIGN KEY ("outlet_id") REFERENCES "outlets"("outletId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "outlet_pricing_configs" ADD CONSTRAINT "outlet_pricing_configs_outlet_id_fkey" FOREIGN KEY ("outlet_id") REFERENCES "outlets"("outletId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "price_quotes" ADD CONSTRAINT "price_quotes_outlet_id_fkey" FOREIGN KEY ("outlet_id") REFERENCES "outlets"("outletId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "suppliers" ADD CONSTRAINT "suppliers_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("tenantId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "purchase_orders" ADD CONSTRAINT "purchase_orders_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("tenantId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "purchase_orders" ADD CONSTRAINT "purchase_orders_outlet_id_fkey" FOREIGN KEY ("outlet_id") REFERENCES "outlets"("outletId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "purchase_orders" ADD CONSTRAINT "purchase_orders_tenant_id_supplier_id_fkey" FOREIGN KEY ("tenant_id", "supplier_id") REFERENCES "suppliers"("tenant_id", "supplier_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "purchase_order_lines" ADD CONSTRAINT "purchase_order_lines_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("tenantId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "purchase_order_lines" ADD CONSTRAINT "purchase_order_lines_tenant_id_po_id_fkey" FOREIGN KEY ("tenant_id", "po_id") REFERENCES "purchase_orders"("tenant_id", "po_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "purchase_order_lines" ADD CONSTRAINT "purchase_order_lines_tenant_id_ingredient_id_fkey" FOREIGN KEY ("tenant_id", "ingredient_id") REFERENCES "ingredients"("tenant_id", "ingredient_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "goods_receipts" ADD CONSTRAINT "goods_receipts_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("tenantId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "goods_receipts" ADD CONSTRAINT "goods_receipts_outlet_id_fkey" FOREIGN KEY ("outlet_id") REFERENCES "outlets"("outletId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "goods_receipts" ADD CONSTRAINT "goods_receipts_tenant_id_po_id_fkey" FOREIGN KEY ("tenant_id", "po_id") REFERENCES "purchase_orders"("tenant_id", "po_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "goods_receipt_lines" ADD CONSTRAINT "goods_receipt_lines_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("tenantId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "goods_receipt_lines" ADD CONSTRAINT "goods_receipt_lines_tenant_id_receipt_id_fkey" FOREIGN KEY ("tenant_id", "receipt_id") REFERENCES "goods_receipts"("tenant_id", "receipt_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "goods_receipt_lines" ADD CONSTRAINT "goods_receipt_lines_tenant_id_po_line_id_fkey" FOREIGN KEY ("tenant_id", "po_line_id") REFERENCES "purchase_order_lines"("tenant_id", "po_line_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "goods_receipt_lines" ADD CONSTRAINT "goods_receipt_lines_tenant_id_ingredient_id_fkey" FOREIGN KEY ("tenant_id", "ingredient_id") REFERENCES "ingredients"("tenant_id", "ingredient_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_counts" ADD CONSTRAINT "stock_counts_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("tenantId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_counts" ADD CONSTRAINT "stock_counts_outlet_id_fkey" FOREIGN KEY ("outlet_id") REFERENCES "outlets"("outletId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_count_lines" ADD CONSTRAINT "stock_count_lines_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("tenantId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_count_lines" ADD CONSTRAINT "stock_count_lines_tenant_id_count_id_fkey" FOREIGN KEY ("tenant_id", "count_id") REFERENCES "stock_counts"("tenant_id", "count_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_count_lines" ADD CONSTRAINT "stock_count_lines_tenant_id_ingredient_id_fkey" FOREIGN KEY ("tenant_id", "ingredient_id") REFERENCES "ingredients"("tenant_id", "ingredient_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_adjustments" ADD CONSTRAINT "stock_adjustments_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("tenantId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_adjustments" ADD CONSTRAINT "stock_adjustments_outlet_id_fkey" FOREIGN KEY ("outlet_id") REFERENCES "outlets"("outletId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_adjustments" ADD CONSTRAINT "stock_adjustments_tenant_id_ingredient_id_fkey" FOREIGN KEY ("tenant_id", "ingredient_id") REFERENCES "ingredients"("tenant_id", "ingredient_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "waste_records" ADD CONSTRAINT "waste_records_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("tenantId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "waste_records" ADD CONSTRAINT "waste_records_outlet_id_fkey" FOREIGN KEY ("outlet_id") REFERENCES "outlets"("outletId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "waste_records" ADD CONSTRAINT "waste_records_tenant_id_ingredient_id_fkey" FOREIGN KEY ("tenant_id", "ingredient_id") REFERENCES "ingredients"("tenant_id", "ingredient_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_transfers" ADD CONSTRAINT "stock_transfers_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("tenantId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_transfers" ADD CONSTRAINT "stock_transfers_from_outlet_id_fkey" FOREIGN KEY ("from_outlet_id") REFERENCES "outlets"("outletId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_transfers" ADD CONSTRAINT "stock_transfers_to_outlet_id_fkey" FOREIGN KEY ("to_outlet_id") REFERENCES "outlets"("outletId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_transfer_lines" ADD CONSTRAINT "stock_transfer_lines_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("tenantId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_transfer_lines" ADD CONSTRAINT "stock_transfer_lines_tenant_id_transfer_id_fkey" FOREIGN KEY ("tenant_id", "transfer_id") REFERENCES "stock_transfers"("tenant_id", "transfer_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_transfer_lines" ADD CONSTRAINT "stock_transfer_lines_tenant_id_ingredient_id_fkey" FOREIGN KEY ("tenant_id", "ingredient_id") REFERENCES "ingredients"("tenant_id", "ingredient_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cash_registers" ADD CONSTRAINT "cash_registers_outlet_id_fkey" FOREIGN KEY ("outlet_id") REFERENCES "outlets"("outletId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cash_movements" ADD CONSTRAINT "cash_movements_outlet_id_fkey" FOREIGN KEY ("outlet_id") REFERENCES "outlets"("outletId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cash_movements" ADD CONSTRAINT "cash_movements_shift_id_fkey" FOREIGN KEY ("shift_id") REFERENCES "shifts"("shift_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "kitchen_tickets" ADD CONSTRAINT "kitchen_tickets_outlet_id_fkey" FOREIGN KEY ("outlet_id") REFERENCES "outlets"("outletId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "kitchen_tickets" ADD CONSTRAINT "kitchen_tickets_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "cafe_orders"("order_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "kitchen_ticket_lines" ADD CONSTRAINT "kitchen_ticket_lines_ticket_id_fkey" FOREIGN KEY ("ticket_id") REFERENCES "kitchen_tickets"("ticket_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "receipts" ADD CONSTRAINT "receipts_outlet_id_fkey" FOREIGN KEY ("outlet_id") REFERENCES "outlets"("outletId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "receipts" ADD CONSTRAINT "receipts_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "cafe_orders"("order_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "print_jobs" ADD CONSTRAINT "print_jobs_outlet_id_fkey" FOREIGN KEY ("outlet_id") REFERENCES "outlets"("outletId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "print_jobs" ADD CONSTRAINT "print_jobs_receipt_id_fkey" FOREIGN KEY ("receipt_id") REFERENCES "receipts"("receipt_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "plan_versions" ADD CONSTRAINT "plan_versions_plan_id_fkey" FOREIGN KEY ("plan_id") REFERENCES "plans"("plan_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "plan_features" ADD CONSTRAINT "plan_features_plan_version_id_fkey" FOREIGN KEY ("plan_version_id") REFERENCES "plan_versions"("version_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "plan_features" ADD CONSTRAINT "plan_features_feature_key_fkey" FOREIGN KEY ("feature_key") REFERENCES "feature_definitions"("feature_key") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tenant_feature_overrides" ADD CONSTRAINT "tenant_feature_overrides_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("tenantId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tenant_feature_overrides" ADD CONSTRAINT "tenant_feature_overrides_feature_key_fkey" FOREIGN KEY ("feature_key") REFERENCES "feature_definitions"("feature_key") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "subscriptions" ADD CONSTRAINT "subscriptions_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("tenantId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "subscriptions" ADD CONSTRAINT "subscriptions_plan_version_id_fkey" FOREIGN KEY ("plan_version_id") REFERENCES "plan_versions"("version_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "subscription_changes" ADD CONSTRAINT "subscription_changes_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("tenantId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "subscription_changes" ADD CONSTRAINT "subscription_changes_subscription_id_fkey" FOREIGN KEY ("subscription_id") REFERENCES "subscriptions"("subscription_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "subscription_changes" ADD CONSTRAINT "subscription_changes_from_plan_version_id_fkey" FOREIGN KEY ("from_plan_version_id") REFERENCES "plan_versions"("version_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "subscription_changes" ADD CONSTRAINT "subscription_changes_to_plan_version_id_fkey" FOREIGN KEY ("to_plan_version_id") REFERENCES "plan_versions"("version_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "subscription_invoices" ADD CONSTRAINT "subscription_invoices_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("tenantId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "subscription_invoices" ADD CONSTRAINT "subscription_invoices_subscription_id_fkey" FOREIGN KEY ("subscription_id") REFERENCES "subscriptions"("subscription_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "subscription_invoices" ADD CONSTRAINT "subscription_invoices_plan_version_id_fkey" FOREIGN KEY ("plan_version_id") REFERENCES "plan_versions"("version_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "subscription_invoice_lines" ADD CONSTRAINT "subscription_invoice_lines_invoice_id_fkey" FOREIGN KEY ("invoice_id") REFERENCES "subscription_invoices"("invoice_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "subscription_invoice_lines" ADD CONSTRAINT "subscription_invoice_lines_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("tenantId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "subscription_billing_payments" ADD CONSTRAINT "subscription_billing_payments_invoice_id_fkey" FOREIGN KEY ("invoice_id") REFERENCES "subscription_invoices"("invoice_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "subscription_billing_payments" ADD CONSTRAINT "subscription_billing_payments_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("tenantId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "support_access_grants" ADD CONSTRAINT "support_access_grants_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("tenantId") ON DELETE CASCADE ON UPDATE CASCADE;

-- RenameIndex
ALTER INDEX "idempotency_records_scope_key" RENAME TO "idempotency_records_tenant_id_outlet_id_actor_id_operation__key";

-- RenameIndex
ALTER INDEX "kitchen_tickets_revision_unique" RENAME TO "kitchen_tickets_tenant_id_outlet_id_order_id_order_revision_key";

-- RenameIndex
ALTER INDEX "merchant_gateway_configs_tenant_provider_env_active_idx" RENAME TO "merchant_gateway_configs_tenant_id_provider_environment_is__idx";

-- RenameIndex
ALTER INDEX "payment_events_tenant_provider_dedupe_key" RENAME TO "payment_events_tenant_id_provider_dedupe_key_key";

-- RenameIndex
ALTER INDEX "payment_intents_idem_key" RENAME TO "payment_intents_tenant_id_outlet_id_actor_id_idempotency_ke_key";

-- RenameIndex
ALTER INDEX "receipts_tenant_outlet_num_key" RENAME TO "receipts_tenant_id_outlet_id_receipt_number_key";

-- RenameIndex
ALTER INDEX "refunds_tenant_payment_idem_key" RENAME TO "refunds_tenant_id_payment_id_idempotency_key_key";


-- ============================================================================
-- Phase 5: RLS Policies, Restricted Runtime Grants, Immutability & Partial UQs
-- ============================================================================

CREATE UNIQUE INDEX IF NOT EXISTS "recipes_tenant_item_no_variant_uq"
  ON "public"."recipes" ("tenant_id", "menu_item_id")
  WHERE "variant_id" IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS "subscriptions_one_active_per_tenant_uq"
  ON "public"."subscriptions" ("tenant_id")
  WHERE "status" IN ('trialing', 'active', 'past_due');

CREATE OR REPLACE FUNCTION "public"."fn_prevent_stock_movement_mutation"()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  RAISE EXCEPTION 'stock_movements is append-only; use compensating movements instead';
END;
$$;

DROP TRIGGER IF EXISTS "trg_stock_movements_immutable" ON "public"."stock_movements";
CREATE TRIGGER "trg_stock_movements_immutable"
  BEFORE UPDATE OR DELETE ON "public"."stock_movements"
  FOR EACH ROW
  EXECUTE FUNCTION "public"."fn_prevent_stock_movement_mutation"();

DO $$
DECLARE
  t text;
  tenant_tables text[] := ARRAY[
    'tenant_feature_overrides',
    'subscriptions',
    'subscription_changes',
    'subscription_invoices',
    'subscription_invoice_lines',
    'subscription_billing_payments',
    'support_access_grants',
    'ingredients',
    'unit_conversions',
    'recipes',
    'recipe_versions',
    'recipe_lines',
    'stock_balances',
    'stock_movements',
    'inventory_effects',
    'inventory_alerts',
    'suppliers',
    'purchase_orders',
    'purchase_order_lines',
    'goods_receipts',
    'goods_receipt_lines',
    'stock_counts',
    'stock_count_lines',
    'stock_adjustments',
    'waste_records',
    'stock_transfers',
    'stock_transfer_lines'
  ];
BEGIN
  FOREACH t IN ARRAY tenant_tables LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('ALTER TABLE public.%I FORCE ROW LEVEL SECURITY', t);
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', t || '_tenant_isolation', t);
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'chiyapos_runtime') THEN
      IF t IN (
        'subscriptions',
        'subscription_changes',
        'subscription_invoices',
        'subscription_invoice_lines',
        'subscription_billing_payments',
        'support_access_grants'
      ) THEN
        EXECUTE format(
          'CREATE POLICY %I ON public.%I FOR ALL TO chiyapos_runtime USING (tenant_id = NULLIF(current_setting(''app.tenant_id'', true), '''')::uuid OR current_setting(''app.platform_scope'', true) = ''true'') WITH CHECK (tenant_id = NULLIF(current_setting(''app.tenant_id'', true), '''')::uuid OR current_setting(''app.platform_scope'', true) = ''true'')',
          t || '_tenant_isolation',
          t
        );
      ELSE
        EXECUTE format(
          'CREATE POLICY %I ON public.%I FOR ALL TO chiyapos_runtime USING (tenant_id = NULLIF(current_setting(''app.tenant_id'', true), '''')::uuid) WITH CHECK (tenant_id = NULLIF(current_setting(''app.tenant_id'', true), '''')::uuid)',
          t || '_tenant_isolation',
          t
        );
      END IF;
      IF t = 'stock_movements' THEN
        EXECUTE format('REVOKE UPDATE, DELETE ON TABLE public.%I FROM chiyapos_runtime', t);
        EXECUTE format('GRANT SELECT, INSERT ON TABLE public.%I TO chiyapos_runtime', t);
      ELSE
        EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.%I TO chiyapos_runtime', t);
      END IF;
    END IF;
  END LOOP;

  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'chiyapos_runtime') THEN
    GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.plans TO chiyapos_runtime;
    GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.plan_versions TO chiyapos_runtime;
    GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.feature_definitions TO chiyapos_runtime;
    GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.plan_features TO chiyapos_runtime;
  END IF;
END
$$;
