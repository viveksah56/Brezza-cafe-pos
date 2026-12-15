-- Phase 3: PAY-001..011, POS-006/007, SHIFT-001, KOT-001, PRINT-001/002
-- Creates payment engine tables, split bills, refunds, reconciliation, jobs,
-- cash registers & movements, kitchen tickets, receipts & print jobs,
-- composite tenant-aware FKs, FORCE RLS, and restricted runtime grants.

-- 1. Enums
CREATE TYPE "public"."GatewayProvider" AS ENUM ('cash', 'manual_card', 'fonepay', 'khalti', 'esewa', 'nepalpay');
CREATE TYPE "public"."GatewayEnvironment" AS ENUM ('sandbox', 'live');
CREATE TYPE "public"."GatewayQualificationStatus" AS ENUM ('unverified', 'sandbox_qualified', 'live_qualified', 'blocked_external');
CREATE TYPE "public"."PaymentIntentStatus" AS ENUM ('created', 'initiating', 'pending', 'succeeded', 'failed', 'expired', 'cancelled', 'unknown');
CREATE TYPE "public"."PaymentEvidenceType" AS ENUM ('cash_drawer', 'manual_recorded', 'khalti_lookup', 'esewa_epay_verified', 'fonepay_verified', 'nepalpay_verified');
CREATE TYPE "public"."RefundStatus" AS ENUM ('requested', 'approved', 'processing', 'succeeded', 'failed', 'unknown', 'rejected');
CREATE TYPE "public"."ReconciliationRunStatus" AS ENUM ('running', 'completed', 'failed');
CREATE TYPE "public"."ReconciliationResolutionStatus" AS ENUM ('open', 'resolved', 'ignored');
CREATE TYPE "public"."PaymentJobType" AS ENUM ('verify_intent', 'reconcile_provider', 'recover_refund');
CREATE TYPE "public"."PaymentJobStatus" AS ENUM ('queued', 'leased', 'completed', 'dead_letter');
CREATE TYPE "public"."BillStatus" AS ENUM ('open', 'partial', 'paid', 'voided');
CREATE TYPE "public"."CashMovementType" AS ENUM ('opening_float', 'cash_sale', 'cash_refund', 'cash_in', 'cash_out', 'safe_drop', 'closing_adjustment');
CREATE TYPE "public"."KitchenTicketStatus" AS ENUM ('queued', 'preparing', 'ready', 'served', 'voided');
CREATE TYPE "public"."PrintFormat" AS ENUM ('thermal_58mm', 'thermal_80mm', 'a4_pdf');
CREATE TYPE "public"."PrintJobStatus" AS ENUM ('generated', 'os_requested', 'bridge_acked', 'printed', 'failed');

-- 2. Cash Registers & Shift Expansion
CREATE TABLE "public"."cash_registers" (
  "register_id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "tenant_id" UUID NOT NULL,
  "outlet_id" UUID NOT NULL,
  "device_id" UUID,
  "name" TEXT NOT NULL,
  "is_active" BOOLEAN NOT NULL DEFAULT true,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "cash_registers_pkey" PRIMARY KEY ("register_id"),
  CONSTRAINT "cash_registers_tenant_id_register_id_key" UNIQUE ("tenant_id", "register_id"),
  CONSTRAINT "cash_registers_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("tenantId") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "cash_registers_tenant_outlet_fk" FOREIGN KEY ("tenant_id", "outlet_id") REFERENCES "public"."outlets"("tenant_id", "outletId") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "cash_registers_tenant_id_outlet_id_is_active_idx" ON "public"."cash_registers"("tenant_id", "outlet_id", "is_active");

ALTER TABLE "public"."shifts"
  ADD COLUMN "variance_paisa" BIGINT,
  ADD COLUMN "register_id" UUID;

CREATE UNIQUE INDEX "shifts_active_register_unique_idx"
  ON "public"."shifts"("tenant_id", "outlet_id", "register_id")
  WHERE "closed_at" IS NULL AND "register_id" IS NOT NULL;

CREATE TABLE "public"."cash_movements" (
  "movement_id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "tenant_id" UUID NOT NULL,
  "outlet_id" UUID NOT NULL,
  "shift_id" UUID NOT NULL,
  "actor_id" UUID NOT NULL,
  "approved_by_id" UUID,
  "type" "public"."CashMovementType" NOT NULL,
  "amount_paisa" BIGINT NOT NULL,
  "reason" TEXT,
  "reference_id" UUID,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "cash_movements_pkey" PRIMARY KEY ("movement_id"),
  CONSTRAINT "cash_movements_amount_nonneg" CHECK ("amount_paisa" >= 0),
  CONSTRAINT "cash_movements_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("tenantId") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "cash_movements_tenant_outlet_fk" FOREIGN KEY ("tenant_id", "outlet_id") REFERENCES "public"."outlets"("tenant_id", "outletId") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "cash_movements_tenant_shift_fk" FOREIGN KEY ("tenant_id", "shift_id") REFERENCES "public"."shifts"("tenant_id", "shift_id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "cash_movements_tenant_id_shift_id_created_at_idx" ON "public"."cash_movements"("tenant_id", "shift_id", "created_at");

-- 3. Merchant Gateway Config
CREATE TABLE "public"."merchant_gateway_configs" (
  "config_id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "tenant_id" UUID NOT NULL,
  "outlet_id" UUID,
  "provider" "public"."GatewayProvider" NOT NULL,
  "environment" "public"."GatewayEnvironment" NOT NULL DEFAULT 'sandbox',
  "alias" TEXT NOT NULL,
  "is_enabled" BOOLEAN NOT NULL DEFAULT false,
  "is_active" BOOLEAN NOT NULL DEFAULT false,
  "qualification_status" "public"."GatewayQualificationStatus" NOT NULL DEFAULT 'unverified',
  "capabilities" JSONB NOT NULL DEFAULT '{}',
  "public_metadata" JSONB NOT NULL DEFAULT '{}',
  "encrypted_secrets" TEXT,
  "secret_key_version" INTEGER NOT NULL DEFAULT 1,
  "secret_version" INTEGER NOT NULL DEFAULT 1,
  "masked_identifier" TEXT,
  "last_tested_at" TIMESTAMPTZ(6),
  "last_test_status" TEXT,
  "activated_by_id" UUID,
  "activated_at" TIMESTAMPTZ(6),
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "merchant_gateway_configs_pkey" PRIMARY KEY ("config_id"),
  CONSTRAINT "merchant_gateway_configs_tenant_id_config_id_key" UNIQUE ("tenant_id", "config_id"),
  CONSTRAINT "merchant_gateway_configs_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("tenantId") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "merchant_gateway_configs_tenant_outlet_fk" FOREIGN KEY ("tenant_id", "outlet_id") REFERENCES "public"."outlets"("tenant_id", "outletId") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "merchant_gateway_configs_tenant_provider_env_active_idx" ON "public"."merchant_gateway_configs"("tenant_id", "provider", "environment", "is_active");

-- 4. Split Bills & Allocations
CREATE TABLE "public"."bills" (
  "bill_id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "tenant_id" UUID NOT NULL,
  "outlet_id" UUID NOT NULL,
  "order_id" UUID NOT NULL,
  "bill_number" TEXT NOT NULL,
  "split_type" TEXT NOT NULL DEFAULT 'full',
  "subtotal_paisa" BIGINT NOT NULL DEFAULT 0,
  "discount_paisa" BIGINT NOT NULL DEFAULT 0,
  "service_charge_paisa" BIGINT NOT NULL DEFAULT 0,
  "taxable_base_paisa" BIGINT NOT NULL DEFAULT 0,
  "vat_paisa" BIGINT NOT NULL DEFAULT 0,
  "rounding_paisa" BIGINT NOT NULL DEFAULT 0,
  "total_paisa" BIGINT NOT NULL DEFAULT 0,
  "paid_paisa" BIGINT NOT NULL DEFAULT 0,
  "status" "public"."BillStatus" NOT NULL DEFAULT 'open',
  "version" BIGINT NOT NULL DEFAULT 1,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "bills_pkey" PRIMARY KEY ("bill_id"),
  CONSTRAINT "bills_amounts_nonneg" CHECK ("total_paisa" >= 0 AND "paid_paisa" >= 0),
  CONSTRAINT "bills_tenant_id_bill_id_key" UNIQUE ("tenant_id", "bill_id"),
  CONSTRAINT "bills_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("tenantId") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "bills_tenant_outlet_fk" FOREIGN KEY ("tenant_id", "outlet_id") REFERENCES "public"."outlets"("tenant_id", "outletId") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "bills_tenant_order_fk" FOREIGN KEY ("tenant_id", "order_id") REFERENCES "public"."cafe_orders"("tenant_id", "order_id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "bills_tenant_id_order_id_status_idx" ON "public"."bills"("tenant_id", "order_id", "status");

CREATE TABLE "public"."bill_line_allocations" (
  "allocation_id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "tenant_id" UUID NOT NULL,
  "bill_id" UUID NOT NULL,
  "order_item_id" UUID NOT NULL,
  "quantity" INTEGER NOT NULL,
  "subtotal_paisa" BIGINT NOT NULL DEFAULT 0,
  "discount_paisa" BIGINT NOT NULL DEFAULT 0,
  "service_charge_paisa" BIGINT NOT NULL DEFAULT 0,
  "vat_paisa" BIGINT NOT NULL DEFAULT 0,
  "total_paisa" BIGINT NOT NULL DEFAULT 0,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "bill_line_allocations_pkey" PRIMARY KEY ("allocation_id"),
  CONSTRAINT "bill_line_allocations_qty_check" CHECK ("quantity" > 0),
  CONSTRAINT "bill_line_allocations_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("tenantId") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "bill_line_allocations_tenant_bill_fk" FOREIGN KEY ("tenant_id", "bill_id") REFERENCES "public"."bills"("tenant_id", "bill_id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "bill_line_allocations_tenant_id_bill_id_idx" ON "public"."bill_line_allocations"("tenant_id", "bill_id");

-- 5. Payment Intents, Attempts, Payments, Allocations, Events
CREATE TABLE "public"."payment_intents" (
  "intent_id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "tenant_id" UUID NOT NULL,
  "outlet_id" UUID NOT NULL,
  "order_id" UUID NOT NULL,
  "bill_id" UUID NOT NULL,
  "config_id" UUID,
  "config_version" INTEGER NOT NULL DEFAULT 1,
  "actor_id" UUID NOT NULL,
  "shift_id" UUID,
  "provider" "public"."GatewayProvider" NOT NULL,
  "environment" "public"."GatewayEnvironment" NOT NULL DEFAULT 'sandbox',
  "requested_paisa" BIGINT NOT NULL,
  "currency" TEXT NOT NULL DEFAULT 'NPR',
  "status" "public"."PaymentIntentStatus" NOT NULL DEFAULT 'created',
  "idempotency_key" TEXT NOT NULL,
  "request_hash" TEXT NOT NULL,
  "correlation_token" TEXT NOT NULL,
  "external_ref" TEXT,
  "provider_txn_id" TEXT,
  "checkout_url" TEXT,
  "qr_payload" TEXT,
  "expires_at" TIMESTAMPTZ(6) NOT NULL,
  "settled_at" TIMESTAMPTZ(6),
  "failure_code" TEXT,
  "failure_reason" TEXT,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "payment_intents_pkey" PRIMARY KEY ("intent_id"),
  CONSTRAINT "payment_intents_amount_pos" CHECK ("requested_paisa" > 0),
  CONSTRAINT "payment_intents_currency_npr" CHECK ("currency" = 'NPR'),
  CONSTRAINT "payment_intents_correlation_token_key" UNIQUE ("correlation_token"),
  CONSTRAINT "payment_intents_tenant_id_intent_id_key" UNIQUE ("tenant_id", "intent_id"),
  CONSTRAINT "payment_intents_idem_key" UNIQUE ("tenant_id", "outlet_id", "actor_id", "idempotency_key"),
  CONSTRAINT "payment_intents_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("tenantId") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "payment_intents_tenant_outlet_fk" FOREIGN KEY ("tenant_id", "outlet_id") REFERENCES "public"."outlets"("tenant_id", "outletId") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "payment_intents_tenant_order_fk" FOREIGN KEY ("tenant_id", "order_id") REFERENCES "public"."cafe_orders"("tenant_id", "order_id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "payment_intents_tenant_bill_fk" FOREIGN KEY ("tenant_id", "bill_id") REFERENCES "public"."bills"("tenant_id", "bill_id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "payment_intents_tenant_id_order_id_status_idx" ON "public"."payment_intents"("tenant_id", "order_id", "status");
CREATE INDEX "payment_intents_external_ref_idx" ON "public"."payment_intents"("external_ref");

CREATE TABLE "public"."payment_attempts" (
  "attempt_id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "tenant_id" UUID NOT NULL,
  "intent_id" UUID NOT NULL,
  "operation" TEXT NOT NULL,
  "status" TEXT NOT NULL,
  "external_ref" TEXT,
  "provider_txn_id" TEXT,
  "safe_metadata" JSONB NOT NULL DEFAULT '{}',
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "payment_attempts_pkey" PRIMARY KEY ("attempt_id"),
  CONSTRAINT "payment_attempts_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("tenantId") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "payment_attempts_tenant_intent_fk" FOREIGN KEY ("tenant_id", "intent_id") REFERENCES "public"."payment_intents"("tenant_id", "intent_id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "payment_attempts_tenant_id_intent_id_idx" ON "public"."payment_attempts"("tenant_id", "intent_id");

CREATE TABLE "public"."payments" (
  "payment_id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "tenant_id" UUID NOT NULL,
  "outlet_id" UUID NOT NULL,
  "order_id" UUID NOT NULL,
  "bill_id" UUID NOT NULL,
  "intent_id" UUID NOT NULL,
  "shift_id" UUID,
  "actor_id" UUID NOT NULL,
  "provider" "public"."GatewayProvider" NOT NULL,
  "environment" "public"."GatewayEnvironment" NOT NULL DEFAULT 'sandbox',
  "evidence_type" "public"."PaymentEvidenceType" NOT NULL,
  "amount_paisa" BIGINT NOT NULL,
  "tendered_paisa" BIGINT NOT NULL DEFAULT 0,
  "change_paisa" BIGINT NOT NULL DEFAULT 0,
  "merchant_ref" TEXT NOT NULL,
  "provider_txn_id" TEXT,
  "settled_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "payments_pkey" PRIMARY KEY ("payment_id"),
  CONSTRAINT "payments_amount_pos" CHECK ("amount_paisa" > 0 AND "tendered_paisa" >= 0 AND "change_paisa" >= 0),
  CONSTRAINT "payments_tenant_id_payment_id_key" UNIQUE ("tenant_id", "payment_id"),
  CONSTRAINT "payments_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("tenantId") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "payments_tenant_outlet_fk" FOREIGN KEY ("tenant_id", "outlet_id") REFERENCES "public"."outlets"("tenant_id", "outletId") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "payments_tenant_order_fk" FOREIGN KEY ("tenant_id", "order_id") REFERENCES "public"."cafe_orders"("tenant_id", "order_id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "payments_tenant_bill_fk" FOREIGN KEY ("tenant_id", "bill_id") REFERENCES "public"."bills"("tenant_id", "bill_id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "payments_tenant_intent_fk" FOREIGN KEY ("tenant_id", "intent_id") REFERENCES "public"."payment_intents"("tenant_id", "intent_id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "payments_tenant_id_outlet_id_settled_at_idx" ON "public"."payments"("tenant_id", "outlet_id", "settled_at");
CREATE INDEX "payments_tenant_id_order_id_idx" ON "public"."payments"("tenant_id", "order_id");
CREATE UNIQUE INDEX "payments_provider_txn_unique_idx"
  ON "public"."payments"("tenant_id", "provider", "environment", "merchant_ref", "provider_txn_id")
  WHERE "provider_txn_id" IS NOT NULL;

CREATE TABLE "public"."payment_allocations" (
  "payment_allocation_id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "tenant_id" UUID NOT NULL,
  "payment_id" UUID NOT NULL,
  "order_id" UUID NOT NULL,
  "bill_id" UUID NOT NULL,
  "amount_paisa" BIGINT NOT NULL,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "payment_allocations_pkey" PRIMARY KEY ("payment_allocation_id"),
  CONSTRAINT "payment_allocations_amount_pos" CHECK ("amount_paisa" > 0),
  CONSTRAINT "payment_allocations_tenant_id_payment_allocation_id_key" UNIQUE ("tenant_id", "payment_allocation_id"),
  CONSTRAINT "payment_allocations_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("tenantId") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "payment_allocations_tenant_payment_fk" FOREIGN KEY ("tenant_id", "payment_id") REFERENCES "public"."payments"("tenant_id", "payment_id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "payment_allocations_tenant_bill_fk" FOREIGN KEY ("tenant_id", "bill_id") REFERENCES "public"."bills"("tenant_id", "bill_id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "payment_allocations_tenant_id_order_id_bill_id_idx" ON "public"."payment_allocations"("tenant_id", "order_id", "bill_id");

CREATE TABLE "public"."payment_events" (
  "event_id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "tenant_id" UUID NOT NULL,
  "intent_id" UUID,
  "provider" "public"."GatewayProvider" NOT NULL,
  "dedupe_key" TEXT NOT NULL,
  "event_type" TEXT NOT NULL,
  "payload_digest" TEXT NOT NULL,
  "safe_payload" JSONB NOT NULL DEFAULT '{}',
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "payment_events_pkey" PRIMARY KEY ("event_id"),
  CONSTRAINT "payment_events_tenant_provider_dedupe_key" UNIQUE ("tenant_id", "provider", "dedupe_key"),
  CONSTRAINT "payment_events_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("tenantId") ON DELETE CASCADE ON UPDATE CASCADE
);

-- 6. Refunds & Refund Allocations
CREATE TABLE "public"."refunds" (
  "refund_id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "tenant_id" UUID NOT NULL,
  "outlet_id" UUID NOT NULL,
  "order_id" UUID NOT NULL,
  "payment_id" UUID NOT NULL,
  "shift_id" UUID,
  "requested_by_id" UUID NOT NULL,
  "approved_by_id" UUID,
  "amount_paisa" BIGINT NOT NULL,
  "reason" TEXT NOT NULL,
  "status" "public"."RefundStatus" NOT NULL DEFAULT 'requested',
  "idempotency_key" TEXT NOT NULL,
  "external_ref" TEXT,
  "provider_refund_id" TEXT,
  "failure_reason" TEXT,
  "completed_at" TIMESTAMPTZ(6),
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "refunds_pkey" PRIMARY KEY ("refund_id"),
  CONSTRAINT "refunds_amount_pos" CHECK ("amount_paisa" > 0),
  CONSTRAINT "refunds_tenant_id_refund_id_key" UNIQUE ("tenant_id", "refund_id"),
  CONSTRAINT "refunds_tenant_payment_idem_key" UNIQUE ("tenant_id", "payment_id", "idempotency_key"),
  CONSTRAINT "refunds_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("tenantId") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "refunds_tenant_outlet_fk" FOREIGN KEY ("tenant_id", "outlet_id") REFERENCES "public"."outlets"("tenant_id", "outletId") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "refunds_tenant_order_fk" FOREIGN KEY ("tenant_id", "order_id") REFERENCES "public"."cafe_orders"("tenant_id", "order_id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "refunds_tenant_payment_fk" FOREIGN KEY ("tenant_id", "payment_id") REFERENCES "public"."payments"("tenant_id", "payment_id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "refunds_tenant_id_order_id_status_idx" ON "public"."refunds"("tenant_id", "order_id", "status");

CREATE TABLE "public"."refund_allocations" (
  "refund_allocation_id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "tenant_id" UUID NOT NULL,
  "refund_id" UUID NOT NULL,
  "payment_allocation_id" UUID NOT NULL,
  "amount_paisa" BIGINT NOT NULL,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "refund_allocations_pkey" PRIMARY KEY ("refund_allocation_id"),
  CONSTRAINT "refund_allocations_amount_pos" CHECK ("amount_paisa" > 0),
  CONSTRAINT "refund_allocations_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("tenantId") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "refund_allocations_tenant_refund_fk" FOREIGN KEY ("tenant_id", "refund_id") REFERENCES "public"."refunds"("tenant_id", "refund_id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "refund_allocations_tenant_pa_fk" FOREIGN KEY ("tenant_id", "payment_allocation_id") REFERENCES "public"."payment_allocations"("tenant_id", "payment_allocation_id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "refund_allocations_tenant_id_refund_id_idx" ON "public"."refund_allocations"("tenant_id", "refund_id");

-- 7. Reconciliation & Jobs
CREATE TABLE "public"."reconciliation_runs" (
  "run_id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "tenant_id" UUID NOT NULL,
  "outlet_id" UUID NOT NULL,
  "provider" "public"."GatewayProvider" NOT NULL,
  "environment" "public"."GatewayEnvironment" NOT NULL DEFAULT 'sandbox',
  "business_date" TEXT NOT NULL,
  "status" "public"."ReconciliationRunStatus" NOT NULL DEFAULT 'running',
  "gross_paisa" BIGINT NOT NULL DEFAULT 0,
  "refund_paisa" BIGINT NOT NULL DEFAULT 0,
  "net_paisa" BIGINT NOT NULL DEFAULT 0,
  "discrepancy_count" INTEGER NOT NULL DEFAULT 0,
  "created_by_id" UUID NOT NULL,
  "completed_at" TIMESTAMPTZ(6),
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "reconciliation_runs_pkey" PRIMARY KEY ("run_id"),
  CONSTRAINT "reconciliation_runs_tenant_id_run_id_key" UNIQUE ("tenant_id", "run_id"),
  CONSTRAINT "reconciliation_runs_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("tenantId") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "reconciliation_runs_tenant_outlet_fk" FOREIGN KEY ("tenant_id", "outlet_id") REFERENCES "public"."outlets"("tenant_id", "outletId") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "reconciliation_runs_tenant_id_outlet_id_business_date_idx" ON "public"."reconciliation_runs"("tenant_id", "outlet_id", "business_date");

CREATE TABLE "public"."reconciliation_items" (
  "item_id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "tenant_id" UUID NOT NULL,
  "run_id" UUID NOT NULL,
  "intent_id" UUID,
  "payment_id" UUID,
  "mismatch_type" TEXT NOT NULL,
  "expected_paisa" BIGINT NOT NULL DEFAULT 0,
  "observed_paisa" BIGINT NOT NULL DEFAULT 0,
  "external_ref" TEXT,
  "evidence" JSONB NOT NULL DEFAULT '{}',
  "resolution_status" "public"."ReconciliationResolutionStatus" NOT NULL DEFAULT 'open',
  "resolved_by_id" UUID,
  "resolution_note" TEXT,
  "resolved_at" TIMESTAMPTZ(6),
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "reconciliation_items_pkey" PRIMARY KEY ("item_id"),
  CONSTRAINT "reconciliation_items_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("tenantId") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "reconciliation_items_tenant_run_fk" FOREIGN KEY ("tenant_id", "run_id") REFERENCES "public"."reconciliation_runs"("tenant_id", "run_id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "reconciliation_items_tenant_id_run_id_resolution_status_idx" ON "public"."reconciliation_items"("tenant_id", "run_id", "resolution_status");

CREATE TABLE "public"."payment_jobs" (
  "job_id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "tenant_id" UUID NOT NULL,
  "intent_id" UUID,
  "job_type" "public"."PaymentJobType" NOT NULL,
  "status" "public"."PaymentJobStatus" NOT NULL DEFAULT 'queued',
  "attempts" INTEGER NOT NULL DEFAULT 0,
  "max_attempts" INTEGER NOT NULL DEFAULT 5,
  "lease_until" TIMESTAMPTZ(6),
  "next_attempt_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "last_error" TEXT,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "payment_jobs_pkey" PRIMARY KEY ("job_id"),
  CONSTRAINT "payment_jobs_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("tenantId") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "payment_jobs_status_next_attempt_at_idx" ON "public"."payment_jobs"("status", "next_attempt_at");
CREATE INDEX "payment_jobs_tenant_id_status_idx" ON "public"."payment_jobs"("tenant_id", "status");

-- 8. Kitchen Tickets & Receipts
CREATE TABLE "public"."kitchen_tickets" (
  "ticket_id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "tenant_id" UUID NOT NULL,
  "outlet_id" UUID NOT NULL,
  "order_id" UUID NOT NULL,
  "ticket_number" TEXT NOT NULL,
  "order_revision" BIGINT NOT NULL DEFAULT 1,
  "station" TEXT NOT NULL DEFAULT 'barista',
  "status" "public"."KitchenTicketStatus" NOT NULL DEFAULT 'queued',
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "kitchen_tickets_pkey" PRIMARY KEY ("ticket_id"),
  CONSTRAINT "kitchen_tickets_tenant_id_ticket_id_key" UNIQUE ("tenant_id", "ticket_id"),
  CONSTRAINT "kitchen_tickets_revision_unique" UNIQUE ("tenant_id", "outlet_id", "order_id", "order_revision", "station"),
  CONSTRAINT "kitchen_tickets_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("tenantId") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "kitchen_tickets_tenant_outlet_fk" FOREIGN KEY ("tenant_id", "outlet_id") REFERENCES "public"."outlets"("tenant_id", "outletId") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "kitchen_tickets_tenant_order_fk" FOREIGN KEY ("tenant_id", "order_id") REFERENCES "public"."cafe_orders"("tenant_id", "order_id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "kitchen_tickets_tenant_id_outlet_id_status_idx" ON "public"."kitchen_tickets"("tenant_id", "outlet_id", "status");

CREATE TABLE "public"."kitchen_ticket_lines" (
  "ticket_line_id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "tenant_id" UUID NOT NULL,
  "ticket_id" UUID NOT NULL,
  "order_item_id" UUID,
  "item_name_snapshot" TEXT NOT NULL,
  "variant_name_snapshot" TEXT,
  "modifiers_summary" TEXT,
  "quantity" INTEGER NOT NULL,
  "status" "public"."KitchenTicketStatus" NOT NULL DEFAULT 'queued',
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "kitchen_ticket_lines_pkey" PRIMARY KEY ("ticket_line_id"),
  CONSTRAINT "kitchen_ticket_lines_qty_pos" CHECK ("quantity" > 0),
  CONSTRAINT "kitchen_ticket_lines_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("tenantId") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "kitchen_ticket_lines_tenant_ticket_fk" FOREIGN KEY ("tenant_id", "ticket_id") REFERENCES "public"."kitchen_tickets"("tenant_id", "ticket_id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "kitchen_ticket_lines_tenant_id_ticket_id_idx" ON "public"."kitchen_ticket_lines"("tenant_id", "ticket_id");

CREATE TABLE "public"."receipts" (
  "receipt_id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "tenant_id" UUID NOT NULL,
  "outlet_id" UUID NOT NULL,
  "order_id" UUID NOT NULL,
  "payment_id" UUID,
  "receipt_number" TEXT NOT NULL,
  "is_partial" BOOLEAN NOT NULL DEFAULT false,
  "reprint_count" INTEGER NOT NULL DEFAULT 0,
  "snapshot" JSONB NOT NULL,
  "created_by_id" UUID NOT NULL,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "receipts_pkey" PRIMARY KEY ("receipt_id"),
  CONSTRAINT "receipts_tenant_id_receipt_id_key" UNIQUE ("tenant_id", "receipt_id"),
  CONSTRAINT "receipts_tenant_outlet_num_key" UNIQUE ("tenant_id", "outlet_id", "receipt_number"),
  CONSTRAINT "receipts_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("tenantId") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "receipts_tenant_outlet_fk" FOREIGN KEY ("tenant_id", "outlet_id") REFERENCES "public"."outlets"("tenant_id", "outletId") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "receipts_tenant_order_fk" FOREIGN KEY ("tenant_id", "order_id") REFERENCES "public"."cafe_orders"("tenant_id", "order_id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "receipts_tenant_id_order_id_idx" ON "public"."receipts"("tenant_id", "order_id");

CREATE TABLE "public"."print_jobs" (
  "print_job_id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "tenant_id" UUID NOT NULL,
  "outlet_id" UUID NOT NULL,
  "receipt_id" UUID NOT NULL,
  "format" "public"."PrintFormat" NOT NULL DEFAULT 'thermal_80mm',
  "status" "public"."PrintJobStatus" NOT NULL DEFAULT 'generated',
  "is_reprint" BOOLEAN NOT NULL DEFAULT false,
  "actor_id" UUID NOT NULL,
  "reason" TEXT,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "print_jobs_pkey" PRIMARY KEY ("print_job_id"),
  CONSTRAINT "print_jobs_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("tenantId") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "print_jobs_tenant_outlet_fk" FOREIGN KEY ("tenant_id", "outlet_id") REFERENCES "public"."outlets"("tenant_id", "outletId") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "print_jobs_tenant_receipt_fk" FOREIGN KEY ("tenant_id", "receipt_id") REFERENCES "public"."receipts"("tenant_id", "receipt_id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "print_jobs_tenant_id_receipt_id_idx" ON "public"."print_jobs"("tenant_id", "receipt_id");

-- 9. Narrow SECURITY DEFINER lookup for unauthenticated provider callbacks (correlation token)
CREATE OR REPLACE FUNCTION public.fn_payment_lookup_intent_by_correlation(p_correlation TEXT)
RETURNS TABLE(intent_id UUID, tenant_id UUID, outlet_id UUID, actor_id UUID, provider TEXT, environment TEXT)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT i.intent_id, i.tenant_id, i.outlet_id, i.actor_id, i.provider::text, i.environment::text
  FROM public.payment_intents i
  WHERE i.correlation_token = p_correlation
  LIMIT 1;
$$;

REVOKE ALL ON FUNCTION public.fn_payment_lookup_intent_by_correlation(TEXT) FROM PUBLIC;
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'chiyapos_runtime') THEN
    GRANT EXECUTE ON FUNCTION public.fn_payment_lookup_intent_by_correlation(TEXT) TO chiyapos_runtime;
  END IF;
END $$;

-- 10. Enable & FORCE Row-Level Security and grant runtime privileges on ALL 19 new tenant tables
DO $$
DECLARE
  t text;
  phase3_tenant_tables text[] := ARRAY[
    'cash_registers',
    'cash_movements',
    'merchant_gateway_configs',
    'bills',
    'bill_line_allocations',
    'payment_intents',
    'payment_attempts',
    'payments',
    'payment_allocations',
    'payment_events',
    'refunds',
    'refund_allocations',
    'reconciliation_runs',
    'reconciliation_items',
    'payment_jobs',
    'kitchen_tickets',
    'kitchen_ticket_lines',
    'receipts',
    'print_jobs'
  ];
BEGIN
  FOREACH t IN ARRAY phase3_tenant_tables LOOP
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
