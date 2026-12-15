-- CreateEnum
CREATE TYPE "CustomerStatus" AS ENUM ('active', 'archived', 'pseudonymized');

-- CreateEnum
CREATE TYPE "ConsentPurpose" AS ENUM ('transactional', 'marketing_sms', 'marketing_email', 'loyalty_program');

-- CreateEnum
CREATE TYPE "CreditEntryType" AS ENUM ('charge', 'repayment', 'refund', 'write_off', 'adjustment');

-- CreateEnum
CREATE TYPE "LoyaltyEntryType" AS ENUM ('earned', 'redeemed', 'expired', 'reversed', 'adjusted');

-- CreateEnum
CREATE TYPE "LoyaltyReservationStatus" AS ENUM ('reserved', 'committed', 'released', 'expired');

-- CreateEnum
CREATE TYPE "SyncEventType" AS ENUM ('offline_order_checkout', 'offline_order_void', 'offline_shift_note');

-- CreateEnum
CREATE TYPE "SyncEventStatus" AS ENUM ('queued', 'sending', 'retry_wait', 'applied', 'duplicate', 'conflict', 'quarantined');

-- CreateEnum
CREATE TYPE "SyncConflictType" AS ENUM ('price_mismatch', 'catalog_missing', 'digest_mismatch', 'version_conflict', 'shift_closed', 'stock_shortage', 'device_revoked', 'lease_expired', 'entitlement_expired', 'invalid_protocol');

-- CreateEnum
CREATE TYPE "SyncResolutionStatus" AS ENUM ('open', 'approved_compensating', 'rejected_voided', 'dismissed');

-- CreateEnum
CREATE TYPE "SyncChangeOperation" AS ENUM ('upsert', 'tombstone');

-- CreateTable
CREATE TABLE "customers" (
    "customer_id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "name_ne" TEXT,
    "phone" TEXT,
    "email" TEXT,
    "notes" TEXT,
    "status" "CustomerStatus" NOT NULL DEFAULT 'active',
    "version" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "customers_pkey" PRIMARY KEY ("customer_id")
);

-- CreateTable
CREATE TABLE "customer_consents" (
    "consent_id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "customer_id" UUID NOT NULL,
    "purpose" "ConsentPurpose" NOT NULL,
    "granted" BOOLEAN NOT NULL,
    "notice_version" TEXT NOT NULL DEFAULT 'v1',
    "source" TEXT NOT NULL DEFAULT 'pos_web',
    "actor_user_id" UUID,
    "revoked_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "customer_consents_pkey" PRIMARY KEY ("consent_id")
);

-- CreateTable
CREATE TABLE "customer_feedbacks" (
    "feedback_id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "customer_id" UUID NOT NULL,
    "outlet_id" UUID,
    "order_id" UUID,
    "rating" INTEGER NOT NULL,
    "comment" TEXT,
    "is_visible" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "customer_feedbacks_pkey" PRIMARY KEY ("feedback_id")
);

-- CreateTable
CREATE TABLE "customer_credit_accounts" (
    "credit_account_id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "customer_id" UUID NOT NULL,
    "credit_limit_paisa" BIGINT NOT NULL DEFAULT 0,
    "outstanding_paisa" BIGINT NOT NULL DEFAULT 0,
    "is_frozen" BOOLEAN NOT NULL DEFAULT false,
    "version" INTEGER NOT NULL DEFAULT 1,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "customer_credit_accounts_pkey" PRIMARY KEY ("credit_account_id")
);

-- CreateTable
CREATE TABLE "customer_credit_ledger_entries" (
    "entry_id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "credit_account_id" UUID NOT NULL,
    "outlet_id" UUID,
    "entry_type" "CreditEntryType" NOT NULL,
    "amount_paisa" BIGINT NOT NULL,
    "remaining_paisa" BIGINT NOT NULL DEFAULT 0,
    "source_ref" TEXT,
    "operation_key" TEXT NOT NULL,
    "reason" TEXT,
    "actor_user_id" UUID,
    "due_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "customer_credit_ledger_entries_pkey" PRIMARY KEY ("entry_id")
);

-- CreateTable
CREATE TABLE "credit_repayment_allocations" (
    "allocation_id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "repayment_id" UUID NOT NULL,
    "charge_id" UUID NOT NULL,
    "amount_paisa" BIGINT NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "credit_repayment_allocations_pkey" PRIMARY KEY ("allocation_id")
);

-- CreateTable
CREATE TABLE "loyalty_program_versions" (
    "program_version_id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "earn_rate_points_per_100" INTEGER NOT NULL DEFAULT 10,
    "min_spend_paisa" BIGINT NOT NULL DEFAULT 10000,
    "point_value_paisa" BIGINT NOT NULL DEFAULT 100,
    "min_redeem_points" BIGINT NOT NULL DEFAULT 50,
    "max_redeem_pct" INTEGER NOT NULL DEFAULT 50,
    "expiry_days" INTEGER NOT NULL DEFAULT 365,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "loyalty_program_versions_pkey" PRIMARY KEY ("program_version_id")
);

-- CreateTable
CREATE TABLE "loyalty_accounts" (
    "loyalty_account_id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "customer_id" UUID NOT NULL,
    "available_points" BIGINT NOT NULL DEFAULT 0,
    "reserved_points" BIGINT NOT NULL DEFAULT 0,
    "lifetime_earned" BIGINT NOT NULL DEFAULT 0,
    "version" INTEGER NOT NULL DEFAULT 1,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "loyalty_accounts_pkey" PRIMARY KEY ("loyalty_account_id")
);

-- CreateTable
CREATE TABLE "loyalty_ledger_entries" (
    "entry_id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "loyalty_account_id" UUID NOT NULL,
    "entry_type" "LoyaltyEntryType" NOT NULL,
    "points" BIGINT NOT NULL,
    "source_ref" TEXT,
    "operation_key" TEXT NOT NULL,
    "program_version" INTEGER NOT NULL DEFAULT 1,
    "reason" TEXT,
    "actor_user_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "loyalty_ledger_entries_pkey" PRIMARY KEY ("entry_id")
);

-- CreateTable
CREATE TABLE "loyalty_reservations" (
    "reservation_id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "loyalty_account_id" UUID NOT NULL,
    "order_ref" TEXT NOT NULL,
    "points" BIGINT NOT NULL,
    "status" "LoyaltyReservationStatus" NOT NULL DEFAULT 'reserved',
    "expires_at" TIMESTAMPTZ(6) NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "loyalty_reservations_pkey" PRIMARY KEY ("reservation_id")
);

-- CreateTable
CREATE TABLE "sync_receipts" (
    "receipt_id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "outlet_id" UUID NOT NULL,
    "device_id" UUID NOT NULL,
    "event_id" UUID NOT NULL,
    "client_order_uuid" UUID NOT NULL,
    "event_type" "SyncEventType" NOT NULL,
    "payload_digest" TEXT NOT NULL,
    "outcome" "SyncEventStatus" NOT NULL,
    "server_order_id" UUID,
    "server_version" INTEGER NOT NULL DEFAULT 1,
    "result_json" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "sync_receipts_pkey" PRIMARY KEY ("receipt_id")
);

-- CreateTable
CREATE TABLE "sync_changes" (
    "change_id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "outlet_id" UUID,
    "revision" BIGSERIAL NOT NULL,
    "entity_type" TEXT NOT NULL,
    "entity_id" TEXT NOT NULL,
    "operation" "SyncChangeOperation" NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "payload" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "sync_changes_pkey" PRIMARY KEY ("change_id")
);

-- CreateTable
CREATE TABLE "sync_conflicts" (
    "conflict_id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "outlet_id" UUID NOT NULL,
    "device_id" UUID NOT NULL,
    "event_id" UUID NOT NULL,
    "client_order_uuid" UUID,
    "conflict_type" "SyncConflictType" NOT NULL,
    "status" "SyncResolutionStatus" NOT NULL DEFAULT 'open',
    "reason" TEXT NOT NULL,
    "local_snapshot" JSONB NOT NULL DEFAULT '{}',
    "server_snapshot" JSONB NOT NULL DEFAULT '{}',
    "captured_paisa" BIGINT NOT NULL DEFAULT 0,
    "resolved_by_id" UUID,
    "resolution_note" TEXT,
    "resolved_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "sync_conflicts_pkey" PRIMARY KEY ("conflict_id")
);

-- CreateTable
CREATE TABLE "device_offline_leases" (
    "lease_id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "outlet_id" UUID NOT NULL,
    "device_id" UUID NOT NULL,
    "actor_user_id" UUID NOT NULL,
    "shift_id" UUID,
    "catalog_version" TEXT NOT NULL,
    "policy_version" TEXT NOT NULL DEFAULT 'v1',
    "capabilities" JSONB NOT NULL DEFAULT '[]',
    "signature" TEXT NOT NULL,
    "issued_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expires_at" TIMESTAMPTZ(6) NOT NULL,
    "revoked_at" TIMESTAMPTZ(6),

    CONSTRAINT "device_offline_leases_pkey" PRIMARY KEY ("lease_id")
);

-- CreateTable
CREATE TABLE "device_sync_states" (
    "state_id" UUID NOT NULL,
    "tenant_id" UUID NOT NULL,
    "outlet_id" UUID,
    "device_id" UUID NOT NULL,
    "app_version" TEXT,
    "protocol_ver" INTEGER NOT NULL DEFAULT 1,
    "last_cursor" TEXT,
    "pending_count" INTEGER NOT NULL DEFAULT 0,
    "conflict_count" INTEGER NOT NULL DEFAULT 0,
    "storage_warn" BOOLEAN NOT NULL DEFAULT false,
    "clock_skew_ms" INTEGER NOT NULL DEFAULT 0,
    "last_contact_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "device_sync_states_pkey" PRIMARY KEY ("state_id")
);

-- CreateIndex
CREATE INDEX "customers_tenant_id_phone_idx" ON "customers"("tenant_id", "phone");

-- CreateIndex
CREATE INDEX "customers_tenant_id_status_idx" ON "customers"("tenant_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "customers_tenant_id_slug_key" ON "customers"("tenant_id", "slug");

-- CreateIndex
CREATE INDEX "customer_consents_tenant_id_customer_id_purpose_idx" ON "customer_consents"("tenant_id", "customer_id", "purpose");

-- CreateIndex
CREATE INDEX "customer_feedbacks_tenant_id_customer_id_created_at_idx" ON "customer_feedbacks"("tenant_id", "customer_id", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "customer_credit_accounts_customer_id_key" ON "customer_credit_accounts"("customer_id");

-- CreateIndex
CREATE INDEX "customer_credit_accounts_tenant_id_outstanding_paisa_idx" ON "customer_credit_accounts"("tenant_id", "outstanding_paisa");

-- CreateIndex
CREATE INDEX "customer_credit_ledger_entries_tenant_id_credit_account_id__idx" ON "customer_credit_ledger_entries"("tenant_id", "credit_account_id", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "customer_credit_ledger_entries_tenant_id_operation_key_key" ON "customer_credit_ledger_entries"("tenant_id", "operation_key");

-- CreateIndex
CREATE INDEX "credit_repayment_allocations_tenant_id_repayment_id_idx" ON "credit_repayment_allocations"("tenant_id", "repayment_id");

-- CreateIndex
CREATE INDEX "loyalty_program_versions_tenant_id_is_active_idx" ON "loyalty_program_versions"("tenant_id", "is_active");

-- CreateIndex
CREATE UNIQUE INDEX "loyalty_program_versions_tenant_id_version_key" ON "loyalty_program_versions"("tenant_id", "version");

-- CreateIndex
CREATE UNIQUE INDEX "loyalty_accounts_customer_id_key" ON "loyalty_accounts"("customer_id");

-- CreateIndex
CREATE INDEX "loyalty_accounts_tenant_id_available_points_idx" ON "loyalty_accounts"("tenant_id", "available_points");

-- CreateIndex
CREATE INDEX "loyalty_ledger_entries_tenant_id_loyalty_account_id_created_idx" ON "loyalty_ledger_entries"("tenant_id", "loyalty_account_id", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "loyalty_ledger_entries_tenant_id_operation_key_key" ON "loyalty_ledger_entries"("tenant_id", "operation_key");

-- CreateIndex
CREATE INDEX "loyalty_reservations_tenant_id_status_idx" ON "loyalty_reservations"("tenant_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "loyalty_reservations_tenant_id_order_ref_key" ON "loyalty_reservations"("tenant_id", "order_ref");

-- CreateIndex
CREATE INDEX "sync_receipts_tenant_id_outlet_id_created_at_idx" ON "sync_receipts"("tenant_id", "outlet_id", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "sync_receipts_tenant_id_device_id_event_id_key" ON "sync_receipts"("tenant_id", "device_id", "event_id");

-- CreateIndex
CREATE UNIQUE INDEX "sync_receipts_tenant_id_client_order_uuid_key" ON "sync_receipts"("tenant_id", "client_order_uuid");

-- CreateIndex
CREATE INDEX "sync_changes_tenant_id_revision_idx" ON "sync_changes"("tenant_id", "revision");

-- CreateIndex
CREATE INDEX "sync_changes_tenant_id_outlet_id_revision_idx" ON "sync_changes"("tenant_id", "outlet_id", "revision");

-- CreateIndex
CREATE INDEX "sync_conflicts_tenant_id_status_created_at_idx" ON "sync_conflicts"("tenant_id", "status", "created_at");

-- CreateIndex
CREATE INDEX "sync_conflicts_tenant_id_outlet_id_idx" ON "sync_conflicts"("tenant_id", "outlet_id");

-- CreateIndex
CREATE INDEX "device_offline_leases_tenant_id_device_id_expires_at_idx" ON "device_offline_leases"("tenant_id", "device_id", "expires_at");

-- CreateIndex
CREATE UNIQUE INDEX "device_sync_states_device_id_key" ON "device_sync_states"("device_id");

-- CreateIndex
CREATE INDEX "device_sync_states_tenant_id_outlet_id_idx" ON "device_sync_states"("tenant_id", "outlet_id");

-- AddForeignKey
ALTER TABLE "customers" ADD CONSTRAINT "customers_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("tenantId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "customer_consents" ADD CONSTRAINT "customer_consents_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("tenantId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "customer_consents" ADD CONSTRAINT "customer_consents_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "customers"("customer_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "customer_feedbacks" ADD CONSTRAINT "customer_feedbacks_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("tenantId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "customer_feedbacks" ADD CONSTRAINT "customer_feedbacks_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "customers"("customer_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "customer_credit_accounts" ADD CONSTRAINT "customer_credit_accounts_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("tenantId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "customer_credit_accounts" ADD CONSTRAINT "customer_credit_accounts_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "customers"("customer_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "customer_credit_ledger_entries" ADD CONSTRAINT "customer_credit_ledger_entries_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("tenantId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "customer_credit_ledger_entries" ADD CONSTRAINT "customer_credit_ledger_entries_credit_account_id_fkey" FOREIGN KEY ("credit_account_id") REFERENCES "customer_credit_accounts"("credit_account_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "credit_repayment_allocations" ADD CONSTRAINT "credit_repayment_allocations_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("tenantId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "credit_repayment_allocations" ADD CONSTRAINT "credit_repayment_allocations_repayment_id_fkey" FOREIGN KEY ("repayment_id") REFERENCES "customer_credit_ledger_entries"("entry_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "credit_repayment_allocations" ADD CONSTRAINT "credit_repayment_allocations_charge_id_fkey" FOREIGN KEY ("charge_id") REFERENCES "customer_credit_ledger_entries"("entry_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "loyalty_program_versions" ADD CONSTRAINT "loyalty_program_versions_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("tenantId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "loyalty_accounts" ADD CONSTRAINT "loyalty_accounts_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("tenantId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "loyalty_accounts" ADD CONSTRAINT "loyalty_accounts_customer_id_fkey" FOREIGN KEY ("customer_id") REFERENCES "customers"("customer_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "loyalty_ledger_entries" ADD CONSTRAINT "loyalty_ledger_entries_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("tenantId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "loyalty_ledger_entries" ADD CONSTRAINT "loyalty_ledger_entries_loyalty_account_id_fkey" FOREIGN KEY ("loyalty_account_id") REFERENCES "loyalty_accounts"("loyalty_account_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "loyalty_reservations" ADD CONSTRAINT "loyalty_reservations_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("tenantId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "loyalty_reservations" ADD CONSTRAINT "loyalty_reservations_loyalty_account_id_fkey" FOREIGN KEY ("loyalty_account_id") REFERENCES "loyalty_accounts"("loyalty_account_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sync_receipts" ADD CONSTRAINT "sync_receipts_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("tenantId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sync_changes" ADD CONSTRAINT "sync_changes_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("tenantId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sync_conflicts" ADD CONSTRAINT "sync_conflicts_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("tenantId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "device_offline_leases" ADD CONSTRAINT "device_offline_leases_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("tenantId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "device_sync_states" ADD CONSTRAINT "device_sync_states_tenant_id_fkey" FOREIGN KEY ("tenant_id") REFERENCES "tenants"("tenantId") ON DELETE CASCADE ON UPDATE CASCADE;

-- Phase 6: Enforce FORCE ROW LEVEL SECURITY and runtime role grants for all tenant-owned tables
DO $$
DECLARE
  t text;
  phase6_tables text[] := ARRAY[
    'sync_receipts',
    'sync_changes',
    'sync_conflicts',
    'device_offline_leases',
    'device_sync_states',
    'customers',
    'customer_consents',
    'customer_feedbacks',
    'customer_credit_accounts',
    'customer_credit_ledger_entries',
    'credit_repayment_allocations',
    'loyalty_program_versions',
    'loyalty_accounts',
    'loyalty_ledger_entries',
    'loyalty_reservations'
  ];
BEGIN
  FOREACH t IN ARRAY phase6_tables LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('ALTER TABLE public.%I FORCE ROW LEVEL SECURITY', t);
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', t || '_tenant_isolation', t);
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'chiyapos_runtime') THEN
      EXECUTE format(
        'CREATE POLICY %I ON public.%I FOR ALL TO chiyapos_runtime USING (tenant_id = NULLIF(current_setting(''app.tenant_id'', true), '''')::uuid) WITH CHECK (tenant_id = NULLIF(current_setting(''app.tenant_id'', true), '''')::uuid)',
        t || '_tenant_isolation',
        t
      );
      IF t IN ('sync_receipts', 'sync_changes', 'loyalty_ledger_entries') THEN
        EXECUTE format('REVOKE UPDATE, DELETE ON TABLE public.%I FROM chiyapos_runtime', t);
        EXECUTE format('GRANT SELECT, INSERT ON TABLE public.%I TO chiyapos_runtime', t);
      ELSE
        EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.%I TO chiyapos_runtime', t);
      END IF;
    END IF;
  END LOOP;

  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'chiyapos_runtime') THEN
    GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO chiyapos_runtime;
  END IF;
END
$$;
